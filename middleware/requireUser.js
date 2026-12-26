const { fromNodeHeaders } = require("better-auth/node");
const { auth } = require("../lib/auth");
const env = require("../config/env");

// ADMIN_EMAIL only counts once the address is confirmed. Otherwise anyone
// could sign up with it and become an admin.
function roleOf(user) {
    const isOwner = user.emailVerified && env.adminEmail && user.email.toLowerCase() === env.adminEmail;
    return isOwner || user.role === "admin" ? "admin" : "user";
}

async function requireUser(req, res, next) {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session) {
        return res.status(401).json({ message: "Sign in to continue" });
    }
    if (session.user.blocked) {
        return res.status(403).json({ message: "This account has been blocked by an admin" });
    }

    const { id, name, email, image } = session.user;
    req.user = { id, name, email, image: image || null, role: roleOf(session.user) };
    next();
}

function requireAdmin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Only admins can do this" });
    }
    next();
}

module.exports = { requireUser, requireAdmin };
