const fs = require("fs/promises");
const path = require("path");

const expensesFilePath = path.join(__dirname, "..", "data", "expenses.json");

// Ensure the JSON storage file exists before any read or write operation.
async function ensureDataFile() {
    try {
        await fs.access(expensesFilePath);
    } catch {
        await fs.writeFile(expensesFilePath, "[]", "utf8");
    }
}

// Read expenses from disk so the API uses persistent storage.
async function readExpenses() {
    await ensureDataFile();

    const fileData = await fs.readFile(expensesFilePath, "utf8");
    if (!fileData.trim()) {
        return [];
    }

    return JSON.parse(fileData);
}

// Write the latest array of expenses back to the JSON file.
async function writeExpenses(expenses) {
    await ensureDataFile();
    await fs.writeFile(expensesFilePath, JSON.stringify(expenses, null, 2), "utf8");
}

// Get all expenses, optionally paginated when query parameters are provided.
async function getAllExpenses(options = {}) {
    const expenses = await readExpenses();

    if (options.page && options.limit) {
        const page = Number(options.page);
        const limit = Number(options.limit);

        if (Number.isNaN(page) || Number.isNaN(limit) || page < 1 || limit < 1) {
            return {
                page: 1,
                limit: expenses.length,
                totalExpenses: expenses.length,
                totalPages: expenses.length ? 1 : 0,
                data: expenses
            };
        }

        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedExpenses = expenses.slice(startIndex, endIndex);

        return {
            page,
            limit,
            totalExpenses: expenses.length,
            totalPages: Math.max(1, Math.ceil(expenses.length / limit)),
            data: paginatedExpenses
        };
    }

    return expenses;
}

async function getExpenseById(id) {
    const expenses = await readExpenses();
    return expenses.find((expense) => expense.id === id);
}

async function getExpensesByCategory(category) {
    const expenses = await readExpenses();
    return expenses.filter((expense) => expense.category === category);
}

async function getExpensesByPaymentMethod(method) {
    const expenses = await readExpenses();
    return expenses.filter((expense) => expense.paymentMethod === method);
}

async function getExpensesByDate(date) {
    const expenses = await readExpenses();
    return expenses.filter((expense) => expense.date === date);
}

// Search expenses by title with case-insensitive partial matching.
async function searchExpensesByTitle(title) {
    const expenses = await readExpenses();
    const normalizedTitle = title.toLowerCase();

    return expenses.filter((expense) => expense.title.toLowerCase().includes(normalizedTitle));
}

async function getSummary() {
    const expenses = await readExpenses();

    if (expenses.length === 0) {
        return {
            totalExpenses: 0,
            numberOfTransactions: 0,
            highestExpense: null,
            averageExpense: 0
        };
    }

    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const highestExpense = expenses.reduce((max, expense) => expense.amount > max.amount ? expense : max);

    return {
        totalExpenses,
        numberOfTransactions: expenses.length,
        highestExpense,
        averageExpense: totalExpenses / expenses.length
    };
}

async function addExpense(expense) {
    const expenses = await readExpenses();
    expenses.push(expense);
    await writeExpenses(expenses);
    return expense;
}

// Update an existing expense and persist the change.
async function updateExpense(id, updatedExpenseData) {
    const expenses = await readExpenses();
    const expenseIndex = expenses.findIndex((expense) => expense.id === id);

    if (expenseIndex === -1) {
        return null;
    }

    expenses[expenseIndex] = {
        ...expenses[expenseIndex],
        ...updatedExpenseData,
        id
    };

    await writeExpenses(expenses);
    return expenses[expenseIndex];
}

// Delete an expense from storage and persist the updated list.
async function deleteExpense(id) {
    const expenses = await readExpenses();
    const expenseIndex = expenses.findIndex((expense) => expense.id === id);

    if (expenseIndex === -1) {
        return null;
    }

    const [deletedExpense] = expenses.splice(expenseIndex, 1);
    await writeExpenses(expenses);
    return deletedExpense;
}

module.exports = {
    getAllExpenses,
    getExpenseById,
    getExpensesByCategory,
    getExpensesByPaymentMethod,
    getExpensesByDate,
    searchExpensesByTitle,
    getSummary,
    addExpense,
    updateExpense,
    deleteExpense
};