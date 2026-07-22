function validateExpense(req, res, next) {
    const { title, amount, category, paymentMethod, date } = req.body;

    if (!title || !amount || !category || !paymentMethod || !date) {
        return res.status(400).json({ message: "All fields are required" });
    }

    if (typeof amount !== "number" || amount <= 0) {
        return res.status(400).json({ message: "Amount must be a positive number" });
    }

    const validPaymentMethods = ["Cash", "Card", "Bank Transfer", "Online"];
    if (!validPaymentMethods.includes(paymentMethod)) {
        return res.status(400).json({ message: "Invalid payment method" });
    }

    const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
    if (!isValidDate) {
        return res.status(400).json({ message: "Date must be in YYYY-MM-DD format" });
    }

    next();
}

module.exports = validateExpense;
