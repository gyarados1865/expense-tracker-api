const path = require("path");
const express = require("express");
const cors = require("cors");
const expensesRoutes = require("./routes/expenses");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the frontend dashboard (public/index.html) as static files.
app.use(express.static(path.join(__dirname, "public")));

app.use("/api", expensesRoutes);

app.get("/api", (req, res) => {
    res.json({ message: "Expense Tracker API is Running" });
});

// Must stay after every route so it receives their errors.
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
