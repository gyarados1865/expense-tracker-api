const expenseModel = require("../models/expenseModel");

async function getAllExpenses(req, res) {
    const expenses = await expenseModel.getAllExpenses(req.query);
    res.json(expenses);
}

async function getExpenseById(req, res) {
    const expense = await expenseModel.getExpenseById(req.params.id);

    if (!expense) {
        return res.status(404).json({ message: "Expense not found" });
    }

    res.json(expense);
}

async function getExpensesByCategory(req, res) {
    const expenses = await expenseModel.getExpensesByCategory(req.params.category);
    res.json(expenses);
}

async function getExpensesByPaymentMethod(req, res) {
    const expenses = await expenseModel.getExpensesByPaymentMethod(req.params.method);
    res.json(expenses);
}

async function getExpensesByDate(req, res) {
    const expenses = await expenseModel.getExpensesByDate(req.params.date);
    res.json(expenses);
}

async function searchExpensesByTitle(req, res) {
    const expenses = await expenseModel.searchExpensesByTitle(req.params.title);
    res.json(expenses);
}

async function getSummary(req, res) {
    const summary = await expenseModel.getSummary();
    res.json(summary);
}

async function createExpense(req, res) {
    const expense = {
        id: Date.now().toString(),
        title: req.body.title,
        amount: req.body.amount,
        category: req.body.category,
        paymentMethod: req.body.paymentMethod,
        date: req.body.date
    };

    const newExpense = await expenseModel.addExpense(expense);
    res.status(201).json(newExpense);
}

async function updateExpense(req, res) {
    const updatedExpense = await expenseModel.updateExpense(req.params.id, {
        title: req.body.title,
        amount: req.body.amount,
        category: req.body.category,
        paymentMethod: req.body.paymentMethod,
        date: req.body.date
    });

    if (!updatedExpense) {
        return res.status(404).json({ message: "Expense not found" });
    }

    res.json({ message: "Expense updated successfully", expense: updatedExpense });
}

async function deleteExpense(req, res) {
    const deletedExpense = await expenseModel.deleteExpense(req.params.id);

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
    createExpense,
    updateExpense,
    deleteExpense
};