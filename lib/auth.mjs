// Sign-in: email and password, one-time codes by email, and Google.
// Better Auth provides the routes under /api/auth and stores users, sessions
// and codes in the same Postgres database as the expenses.
//
// This is an ES module because Better Auth is one, and Vercel can't require()
// those. The rest of the server loads this file with await import().

import { AsyncLocalStorage } from "node:async_hooks";
import { betterAuth } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { emailOTP } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import env from "../config/env.js";
import db from "../db/index.js";
import mailer from "./mailer.js";
import sentCodes from "../models/sentCodeModel.js";
import rules from "../public/js/account-rules.js";

// Better Auth logs a mail that couldn't be sent and answers as if it had been.
// This keeps a note for the request being handled, so the answer can say so.
const currentRequest = new AsyncLocalStorage();

async function sendVerificationOTP(code) {
    const request = currentRequest.getStore() || {};
    try {
        if (!(await sentCodes.allowCode(code.email, request.visitor || null))) {
            throw new APIError("BAD_REQUEST", {
                code: "TOO_MANY_CODES",
                message: "Too many codes were sent. Try again in an hour"
            });
        }
        await mailer.sendCode(code);
    } catch (err) {
        request.mailProblem = err instanceof APIError
            ? err
            : new APIError("BAD_GATEWAY", { code: "MAIL_NOT_SENT", message: "The email couldn't be sent" });
        throw err;
    }
}

const reportUnsentMail = createAuthMiddleware(async () => {
    const problem = currentRequest.getStore()?.mailProblem;
    if (problem) throw problem;
});

// Vercel sets this header itself, so a visitor can't fake it.
const VISITOR_HEADER = process.env.VERCEL ? "x-vercel-forwarded-for" : null;

const trustedOrigins = [env.siteUrl, "expensetracker://"]; // the site and the mobile app
if (env.previewUrl) trustedOrigins.push(env.previewUrl);
if (!env.isProduction) trustedOrigins.push("exp://", "exp://**", "http://localhost:8081"); // Expo during development

function refuse(field, message) {
    if (message) throw new APIError("BAD_REQUEST", { code: "INVALID_FIELD", field, message });
}

/**
 * Says whether a confirmed account has this address. A sign-up that was never
 * confirmed is cleared instead, so that its password can't be used later.
 */
async function isEmailTaken(context, email) {
    const existing = await context.internalAdapter.findUserByEmail(email.trim().toLowerCase());
    if (!existing) return false;
    if (existing.user.emailVerified) return true;
    await context.internalAdapter.deleteUser(existing.user.id);
    return false;
}

/** Runs before Better Auth looks for an account with the Google user's address. */
async function clearUnconfirmedSignUp(profile) {
    if (profile.email_verified) await isEmailTaken(await auth.$context, profile.email);
    return {};
}

/** Google also has accounts whose address was never confirmed. */
function checkGoogleUser({ user, source }) {
    if (source.method === "oauth" && !user.emailVerified) {
        return { error: "email_not_confirmed", errorDescription: "Google hasn't confirmed this email address" };
    }
}

const checkRequest = createAuthMiddleware(async (ctx) => {
    const body = ctx.body || {};

    if (ctx.path === "/sign-up/email") {
        refuse("name", rules.checkName(body.name));
        refuse("email", rules.checkEmail(body.email));
        refuse("password", rules.checkNewPassword(body.password, body.email));
        // Better Auth would answer as if the sign-up had worked.
        if (await isEmailTaken(ctx.context, body.email)) {
            throw new APIError("UNPROCESSABLE_ENTITY", {
                code: "EMAIL_TAKEN",
                field: "email",
                message: "This email already has an account"
            });
        }
    }
    if (ctx.path === "/email-otp/reset-password") {
        refuse("password", rules.checkNewPassword(body.password, body.email));
    }
    if (ctx.path === "/change-password") {
        refuse("newPassword", rules.checkNewPassword(body.newPassword));
    }
    if (ctx.path === "/update-user" && "name" in body) {
        refuse("name", rules.checkName(body.name));
    }
});

export const auth = betterAuth({
    appName: "ExpenseTracker",
    baseURL: env.siteUrl,
    secret: env.authSecret,
    database: db.authDatabase,
    trustedOrigins,

    emailAndPassword: {
        enabled: true,
        requireEmailVerification: true,
        minPasswordLength: rules.PASSWORD_MIN,
        maxPasswordLength: rules.PASSWORD_MAX,
        revokeSessionsOnPasswordReset: true
    },
    emailVerification: {
        sendOnSignIn: true, // an unconfirmed user who signs in gets a fresh code
        autoSignInAfterVerification: true
    },
    socialProviders: env.googleEnabled
        ? { google: { ...env.google, prompt: "select_account", mapProfileToUser: clearUnconfirmedSignUp } }
        : {},
    onAPIError: { errorURL: `${env.siteUrl}/login` }, // for a Google sign-in that came back too late

    user: {
        validateUserInfo: checkGoogleUser,
        additionalFields: {
            // input: false means nobody can set these through the sign-up form
            role: { type: "string", required: false, defaultValue: "user", input: false },
            blocked: { type: "boolean", required: false, defaultValue: false, input: false }
        }
    },

    hooks: { before: checkRequest, after: reportUnsentMail },
    databaseHooks: {
        session: {
            create: {
                before: async (session) => {
                    const { rows } = await db.query('select blocked from "user" where id = $1', [session.userId]);
                    if (rows[0]?.blocked) {
                        throw new APIError("FORBIDDEN", {
                            code: "ACCOUNT_BLOCKED",
                            message: "This account has been blocked by an admin"
                        });
                    }
                }
            }
        }
    },

    rateLimit: { enabled: true, storage: "database" },
    advanced: {
        ipAddress: {
            ipAddressHeaders: VISITOR_HEADER ? [VISITOR_HEADER] : []
        }
    },

    plugins: [
        emailOTP({
            sendVerificationOTP,
            overrideDefaultEmailVerification: true,
            otpLength: rules.CODE_LENGTH,
            expiresIn: 300,
            allowedAttempts: 3,
            storeOTP: "hashed",
            rateLimit: { window: 60, max: 5 }
        }),
        expo()
    ]
});

const handler = toNodeHandler(auth);

/** Express handler for everything under /api/auth. */
export function handleAuth(req, res) {
    const visitor = VISITOR_HEADER ? req.headers[VISITOR_HEADER] : req.socket.remoteAddress;
    return currentRequest.run({ visitor }, () => handler(req, res));
}

/** The session of whoever sent this request, or null. */
export function getSession(req) {
    return auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
}
