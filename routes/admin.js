const express = require("express");
const adminController = require("../controllers/adminController");

const router = express.Router();

router.get("/users", adminController.getUsers);
router.patch("/users/:id", adminController.updateUser);
router.get("/activity", adminController.getActivity);

module.exports = router;
