const express = require("express");
const budgetController = require("../controllers/budgetController");

const router = express.Router();

router.get("/", budgetController.getBudget);
router.put("/", budgetController.updateBudget);

module.exports = router;
