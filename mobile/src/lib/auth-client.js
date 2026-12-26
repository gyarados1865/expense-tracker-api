import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { API_URL, APP_SCHEME } from "./config";

/** The session cookie is kept in the phone's encrypted storage. */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({ scheme: APP_SCHEME, storagePrefix: APP_SCHEME, storage: SecureStore }),
    emailOTPClient(),
  ],
});

/** Better Auth's messages are written for developers, so say it our way. */
const ERROR_TEXT = {
  INVALID_EMAIL_OR_PASSWORD: ["password", "The email or password is wrong"],
  INVALID_EMAIL: ["email", "Enter an address like name@example.com"],
  OTP_EXPIRED: ["otp", "This code has expired. Send a new one"],
  INVALID_OTP: ["otp", "That code isn't right"],
  TOO_MANY_ATTEMPTS: ["otp", "Too many wrong tries. Send a new code"],
  USER_NOT_FOUND: ["otp", "That code isn't right"],
  MAIL_NOT_SENT: [null, "We couldn't send the email. Try again in a few minutes"],
};

export class SignInError extends Error {
  constructor(message, { code, field } = {}) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

/** Runs a sign-in request and throws a SignInError that says what to show, and by which field. */
export async function ask(request) {
  let result;
  try {
    result = await request;
  } catch {
    throw new SignInError("Can't reach the server. Check your connection and try again");
  }

  const { data, error } = result;
  if (!error) return data;
  if (!error.status) throw new SignInError("Can't reach the server. Check your connection and try again");
  if (error.status === 429) throw new SignInError("Too many tries. Wait a minute and try again");

  const known = ERROR_TEXT[error.code];
  if (known) throw new SignInError(known[1], { code: error.code, field: known[0] });
  const message = error.status >= 500 ? "Something went wrong on our side. Try again in a moment" : error.message;
  throw new SignInError(message || "That didn't work. Try again", { code: error.code, field: error.field });
}
