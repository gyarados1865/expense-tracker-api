const { roleOf } = require("../lib/roles");

async function requireUser(req, res, next) {
    const { getSession } = await import("../lib/auth.mjs");
    const session = await getSession(req);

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
