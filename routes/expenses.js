const express = require("express");
const expenseController = require("../controllers/expenseController");
const validateExpense = require("../middleware/validateExpense");

const router = express.Router();

// Postgres can't compare text with a null character, so nothing can match it.
router.use((req, res, next) => {
    if (/%00/.test(req.url)) {
        return res.status(400).json({ message: "The address contains a character that can't be used" });
    }
    next();
});

router.get("/expenses/summary", expenseController.getSummary);
router.get("/expenses/category/:category", expenseController.getExpensesByCategory);
router.get("/expenses/payment/:method", expenseController.getExpensesByPaymentMethod);
router.get("/expenses/date/:date", expenseController.getExpensesByDate);
router.get("/expenses/search/:title", expenseController.searchExpensesByTitle);
router.get("/expenses/:id", expenseController.getExpenseById);
router.get("/expenses", expenseController.getAllExpenses);
router.post("/expenses", validateExpense, expenseController.createExpense);
router.put("/expenses/:id", validateExpense, expenseController.updateExpense);
router.delete("/expenses/:id", expenseController.deleteExpense);

module.exports = router;
