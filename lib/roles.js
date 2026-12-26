const env = require("../config/env");

// ADMIN_EMAIL only counts once the address is confirmed. Otherwise anyone
// could sign up with it and become an admin.
function isOwner(user) {
    return Boolean(user.emailVerified && env.adminEmail && user.email.toLowerCase() === env.adminEmail);
}

function roleOf(user) {
    return isOwner(user) || user.role === "admin" ? "admin" : "user";
}

module.exports = { isOwner, roleOf };
