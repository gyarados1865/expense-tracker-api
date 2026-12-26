const validPaymentMethods = ["Cash", "Card", "Bank Transfer", "Online"];

function isFilledString(value) {
    return typeof value === "string" && value.trim() !== "";
}

// The pattern alone accepts dates like 2026-02-31, so check the calendar too.
function isCalendarDate(value) {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateExpense(req, res, next) {
    // Express leaves req.body undefined when a request has no JSON body.
    const { title, amount, category, paymentMethod, date } = req.body || {};

    if (!isFilledString(title) || amount == null || !isFilledString(category) || !paymentMethod || !date) {
        return res.status(400).json({ message: "All fields are required" });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ message: "Amount must be a positive number" });
    }

    if (!validPaymentMethods.includes(paymentMethod)) {
        return res.status(400).json({ message: "Invalid payment method" });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: "Date must be in YYYY-MM-DD format" });
    }

    if (!isCalendarDate(date)) {
        return res.status(400).json({ message: "Date is not a real calendar date" });
    }

    next();
}

module.exports = validateExpense;
