const express = require("express");
const expenseController = require("../controllers/expenseController");
const validateExpense = require("../middleware/validateExpense");

const router = express.Router();

router.get("/expenses/trends", expenseController.getTrends);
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
