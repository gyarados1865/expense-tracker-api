const { PAYMENT_METHODS, LIMITS } = require("../config/constants");

// Postgres text can't hold a null character, so treat it as not filled in.
function isFilledString(value) {
    return typeof value === "string" && value.trim() !== "" && !value.includes("\0");
}

// The pattern alone accepts dates like 2026-02-31, so check the calendar too.
function isCalendarDate(value) {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= "1900-01-01";
}

function findProblem({ title, amount, category, paymentMethod, date }) {
    if (!isFilledString(title) || amount == null || !isFilledString(category) || !paymentMethod || !date) {
        return "All fields are required";
    }
    if (!Number.isFinite(amount) || amount <= 0) return "Amount must be a positive number";
    if (amount < 0.01) return "Amount must be at least 0.01";
    if (amount > LIMITS.amount) return "Amount is too large";
    if (title.trim().length > LIMITS.title) return `Title can have at most ${LIMITS.title} characters`;
    if (category.trim().length > LIMITS.category) return `Category can have at most ${LIMITS.category} characters`;
    if (!PAYMENT_METHODS.includes(paymentMethod)) return "Invalid payment method";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Date must be in YYYY-MM-DD format";
    if (!isCalendarDate(date)) return "Date is not a real calendar date";
    return null;
}

function validateExpense(req, res, next) {
    // Express leaves req.body undefined when a request has no JSON body.
    const body = req.body || {};
    const problem = findProblem(body);
    if (problem) {
        return res.status(400).json({ message: problem });
    }

    // Only the checked fields go any further.
    req.expense = {
        title: body.title.trim(),
        amount: body.amount,
        category: body.category.trim(),
        paymentMethod: body.paymentMethod,
        date: body.date
    };
    next();
}

module.exports = validateExpense;
