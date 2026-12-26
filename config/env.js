// Reads every setting from the environment in one place.
// Locally they come from a .env file, on Vercel from the project settings.

const fs = require("fs");
const path = require("path");

const envFile = path.join(__dirname, "..", ".env");
if (fs.existsSync(envFile)) {
    process.loadEnvFile(envFile); // real environment variables win over the file
}

const read = (name) => (process.env[name] || "").trim();

const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
const port = Number(process.env.PORT) || 3000;

function siteUrl() {
    if (read("APP_URL")) return read("APP_URL").replace(/\/+$/, "");
    if (read("VERCEL_PROJECT_PRODUCTION_URL")) return `https://${read("VERCEL_PROJECT_PRODUCTION_URL")}`;
    return `http://localhost:${port}`;
}

const env = {
    isProduction,
    port,
    siteUrl: siteUrl(),
    // A preview deployment has its own address besides the production one.
    previewUrl: read("VERCEL_URL") ? `https://${read("VERCEL_URL")}` : null,
    databaseUrl: read("DATABASE_URL"),
    authSecret: read("BETTER_AUTH_SECRET"),
    adminEmail: read("ADMIN_EMAIL").toLowerCase(),
    google: { clientId: read("GOOGLE_CLIENT_ID"), clientSecret: read("GOOGLE_CLIENT_SECRET") },
    mail: { user: read("GMAIL_USER"), password: read("GMAIL_APP_PASSWORD").replace(/\s/g, "") }
};

env.googleEnabled = Boolean(env.google.clientId && env.google.clientSecret);

// The local fallbacks below are open to anyone who reads this repository, so
// a public server must refuse to start with them.
if (isProduction) {
    const missing = [];
    if (!env.databaseUrl) missing.push("DATABASE_URL");
    if (env.authSecret.length < 32) missing.push("BETTER_AUTH_SECRET (at least 32 characters)");
    if (missing.length) throw new Error(`Missing settings: ${missing.join(", ")}. See .env.example`);
} else if (!env.authSecret) {
    env.authSecret = "local-development-only-not-a-real-secret";
}

module.exports = env;
