const path = require("path");
const express = require("express");
const cors = require("cors");
const env = require("./config/env");
const { canSendMail } = require("./lib/mailer");
const { requireUser, requireAdmin } = require("./middleware/requireUser");
const rejectNullCharacters = require("./middleware/rejectNullCharacters");
const adminRoutes = require("./routes/admin");
const budgetRoutes = require("./routes/budget");
const expensesRoutes = require("./routes/expenses");
const errorHandler = require("./middleware/errorHandler");

const app = express();
app.disable("x-powered-by");

// These answers are private, so browsers shouldn't keep a copy.
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Sign-in routes read the raw request, so they come before express.json().
app.all("/api/auth/*splat", async (req, res) => {
    const { handleAuth } = await import("./lib/auth.mjs");
    return handleAuth(req, res);
});

app.use(cors());
app.use(express.json());
app.use(rejectNullCharacters);

// Serve the pages. "extensions" lets /login open public/login.html.
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

app.get("/api", (req, res) => {
    res.json({ message: "Expense Tracker API is Running" });
});

// What the sign-in pages need to know before anyone has signed in.
app.get("/api/sign-in-options", (req, res) => {
    res.json({ google: env.googleEnabled, codesInTerminal: !canSendMail && !env.isProduction });
});

app.get("/api/me", requireUser, (req, res) => {
    res.json(req.user);
});

app.use("/api/admin", requireUser, requireAdmin, adminRoutes);
app.use("/api/budget", requireUser, budgetRoutes);
app.use("/api", requireUser, expensesRoutes);

// Must stay after every route so it receives their errors.
app.use(errorHandler);

// Vercel imports the app and calls it itself. Everywhere else, start it here.
if (require.main === module) {
    const migrate = require("./db/migrate");
    migrate()
        .then(() => app.listen(env.port, () => console.log(`Server running on ${env.siteUrl}`)))
        .catch((err) => {
            console.error("Could not start:", err);
            process.exit(1);
        });
}

module.exports = app;
