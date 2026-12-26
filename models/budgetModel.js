const db = require("../db");

// Each user has at most one budget. It is the amount for a month and applies
// to every month until they change it.

async function getBudget(userId) {
    const { rows } = await db.query("select amount::float8 as amount from budgets where user_id = $1", [userId]);
    return { amount: rows[0]?.amount ?? null };
}

/** Pass null to remove the budget. */
async function setBudget(userId, amount) {
    if (amount === null) {
        await db.query("delete from budgets where user_id = $1", [userId]);
    } else {
        await db.query(
            `insert into budgets (user_id, amount) values ($1, $2)
             on conflict (user_id) do update set amount = excluded.amount, updated_at = now()`,
            [userId, amount]
        );
    }
    return getBudget(userId);
}

module.exports = { getBudget, setBudget };
