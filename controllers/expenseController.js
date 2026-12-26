const expenseModel = require("../models/expenseModel");

async function getAllExpenses(req, res) {
    const expenses = await expenseModel.getAllExpenses(req.user.id, req.query);
    res.json(expenses);
}

async function getExpenseById(req, res) {
    const expense = await expenseModel.getExpenseById(req.user.id, req.params.id);

    if (!expense) {
        return res.status(404).json({ message: "Expense not found" });
    }

    res.json(expense);
}

async function getExpensesByCategory(req, res) {
    const expenses = await expenseModel.getExpensesByCategory(req.user.id, req.params.category);
    res.json(expenses);
}

async function getExpensesByPaymentMethod(req, res) {
    const expenses = await expenseModel.getExpensesByPaymentMethod(req.user.id, req.params.method);
    res.json(expenses);
}

async function getExpensesByDate(req, res) {
    const expenses = await expenseModel.getExpensesByDate(req.user.id, req.params.date);
    res.json(expenses);
}

async function searchExpensesByTitle(req, res) {
    const expenses = await expenseModel.searchExpensesByTitle(req.user.id, req.params.title);
    res.json(expenses);
}

async function getTrends(req, res) {
    res.json(await expenseModel.getTrends(req.user.id));
}

async function getSummary(req, res) {
    const summary = await expenseModel.getSummary(req.user.id);
    res.json(summary);
}

async function createExpense(req, res) {
    const newExpense = await expenseModel.addExpense(req.user.id, req.expense);
    res.status(201).json(newExpense);
}

async function updateExpense(req, res) {
    const updatedExpense = await expenseModel.updateExpense(req.user.id, req.params.id, req.expense);

    if (!updatedExpense) {
        return res.status(404).json({ message: "Expense not found" });
    }

    res.json({ message: "Expense updated successfully", expense: updatedExpense });
}

async function deleteExpense(req, res) {
    const deletedExpense = await expenseModel.deleteExpense(req.user.id, req.params.id);

    if (!deletedExpense) {
        return res.status(404).json({ message: "Expense not found" });
    }

    res.json({ message: "Expense deleted successfully", expense: deletedExpense });
}

module.exports = {
    getAllExpenses,
    getExpenseById,
    getExpensesByCategory,
    getExpensesByPaymentMethod,
    getExpensesByDate,
    searchExpensesByTitle,
    getSummary,
    getTrends,
    createExpense,
    updateExpense,
    deleteExpense
};