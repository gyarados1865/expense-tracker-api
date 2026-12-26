const budgetModel = require("../models/budgetModel");
const { LIMITS } = require("../config/constants");

function findProblem(amount) {
    if (amount === null) return null;
    if (!Number.isFinite(amount) || amount < 1) return "Budget must be a number of at least 1, or null to remove it";
    if (amount > LIMITS.amount) return "Budget is too large";
    return null;
}

async function getBudget(req, res) {
    res.json(await budgetModel.getBudget(req.user.id));
}

async function updateBudget(req, res) {
    const amount = req.body?.amount;
    const problem = findProblem(amount);
    if (problem) {
        return res.status(400).json({ message: problem });
    }
    res.json(await budgetModel.setBudget(req.user.id, amount));
}

module.exports = { getBudget, updateBudget };
