const adminModel = require("../models/adminModel");

async function getUsers(req, res) {
    res.json(await adminModel.getUsers());
}

async function getActivity(req, res) {
    res.json(await adminModel.getActivity());
}

async function updateUser(req, res) {
    const { role, blocked } = req.body || {};
    const hasRole = role !== undefined;
    const hasBlocked = blocked !== undefined;

    if (!hasRole && !hasBlocked) {
        return res.status(400).json({ message: "Send a role or a blocked value to change" });
    }
    if (hasRole && role !== "admin" && role !== "user") {
        return res.status(400).json({ message: "Role must be admin or user" });
    }
    if (hasBlocked && typeof blocked !== "boolean") {
        return res.status(400).json({ message: "Blocked must be true or false" });
    }
    // This also means there is always at least one admin left.
    if (req.params.id === req.user.id) {
        return res.status(400).json({ message: "You can't change your own role or block yourself" });
    }

    const user = await adminModel.getUser(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    if (user.isOwner) {
        return res.status(403).json({ message: "The owner's account can't be changed" });
    }
    if (role === "admin" && !user.confirmed) {
        return res.status(400).json({ message: "They need to confirm their email address first" });
    }

    if (hasRole) await adminModel.setRole(user.id, role);
    if (hasBlocked) await adminModel.setBlocked(user.id, blocked);
    res.json(await adminModel.getUser(user.id));
}

module.exports = { getUsers, getActivity, updateUser };
