// Sign-in: email and password, one-time codes by email, and Google.
// Better Auth provides the routes under /api/auth and stores users, sessions
// and codes in the same Postgres database as the expenses.

const { AsyncLocalStorage } = require("node:async_hooks");
const { betterAuth } = require("better-auth");
const { createAuthMiddleware, APIError } = require("better-auth/api");
const { toNodeHandler } = require("better-auth/node");
const { emailOTP } = require("better-auth/plugins");
const { expo } = require("@better-auth/expo");
const env = require("../config/env");
const db = require("../db");
const { sendCode } = require("./mailer");
const rules = require("../public/js/account-rules");

// Better Auth logs a mail that couldn't be sent and answers as if it had been.
// This keeps a note for the request being handled, so the answer can say so.
const currentRequest = new AsyncLocalStorage();

async function sendVerificationOTP(code) {
    try {
        await sendCode(code);
    } catch (err) {
        const request = currentRequest.getStore();
        if (request) request.mailFailed = true;
        throw err;
    }
}

const reportUnsentMail = createAuthMiddleware(async () => {
    if (currentRequest.getStore()?.mailFailed) {
        throw new APIError("BAD_GATEWAY", { code: "MAIL_NOT_SENT", message: "The email couldn't be sent" });
    }
});

const googleEnabled = Boolean(env.google.clientId && env.google.clientSecret);

const trustedOrigins = [env.siteUrl, "expensetracker://"]; // the site and the mobile app
if (env.previewUrl) trustedOrigins.push(env.previewUrl);
if (!env.isProduction) trustedOrigins.push("exp://", "exp://**", "http://localhost:8081"); // Expo during development

function refuse(field, message) {
    if (message) throw new APIError("BAD_REQUEST", { code: "INVALID_FIELD", field, message });
}

/**
 * With email verification on, Better Auth answers a sign-up for a taken
 * address as if it had worked. This says so instead, and clears an earlier
 * sign-up that was never confirmed so its password can't be used later.
 */
async function makeRoomForSignUp(context, email) {
    const existing = await context.internalAdapter.findUserByEmail(email.trim().toLowerCase());
    if (!existing) return;
    if (existing.user.emailVerified) {
        throw new APIError("UNPROCESSABLE_ENTITY", {
            code: "EMAIL_TAKEN",
            field: "email",
            message: "This email already has an account"
        });
    }
    await context.internalAdapter.deleteUser(existing.user.id);
}

const checkRequest = createAuthMiddleware(async (ctx) => {
    const body = ctx.body || {};

    if (ctx.path === "/sign-up/email") {
        refuse("name", rules.checkName(body.name));
        refuse("email", rules.checkEmail(body.email));
        refuse("password", rules.checkNewPassword(body.password, body.email));
        await makeRoomForSignUp(ctx.context, body.email);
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

const auth = betterAuth({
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
    socialProviders: googleEnabled
        ? { google: { ...env.google, prompt: "select_account" } }
        : {},

    user: {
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
            // Vercel sets this header itself, so a visitor can't fake it.
            ipAddressHeaders: process.env.VERCEL ? ["x-vercel-forwarded-for"] : []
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
function handleAuth(req, res) {
    return currentRequest.run({ mailFailed: false }, () => handler(req, res));
}

module.exports = { auth, handleAuth, googleEnabled };
