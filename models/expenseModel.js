const db = require("../db");

// Every function takes the id of the signed-in user first and only ever
// touches that user's rows.

const COLUMNS = `
    id::text as id,
    title,
    amount::float8 as amount,
    category,
    payment_method as "paymentMethod",
    to_char(date, 'YYYY-MM-DD') as date`;

async function findExpenses(userId, condition = "true", params = []) {
    const { rows } = await db.query(
        `select ${COLUMNS} from expenses where user_id = $1 and ${condition} order by expenses.id`,
        [userId, ...params]
    );
    return rows;
}

// Get all expenses, optionally paginated when query parameters are provided.
async function getAllExpenses(userId, options = {}) {
    if (!options.page || !options.limit) {
        return findExpenses(userId);
    }

    const page = Math.floor(Number(options.page));
    const limit = Math.floor(Number(options.limit));
    const { rows } = await db.query("select count(*)::int as total from expenses where user_id = $1", [userId]);
    const total = rows[0].total;

    if (!Number.isSafeInteger(page) || !Number.isSafeInteger(limit) || page < 1 || limit < 1) {
        return {
            page: 1,
            limit: total,
            totalExpenses: total,
            totalPages: total ? 1 : 0,
            data: await findExpenses(userId)
        };
    }

    const { rows: data } = await db.query(
        `select ${COLUMNS} from expenses where user_id = $1 order by expenses.id limit $2 offset $3`,
        [userId, limit, Math.min((page - 1) * limit, Number.MAX_SAFE_INTEGER)]
    );
    return {
        page,
        limit,
        totalExpenses: total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        data
    };
}

async function getExpenseById(userId, id) {
    // Compared as text, so an id that isn't a number finds nothing.
    const [expense] = await findExpenses(userId, "expenses.id::text = $2", [id]);
    return expense;
}

function getExpensesByCategory(userId, category) {
    return findExpenses(userId, "category = $2", [category]);
}

function getExpensesByPaymentMethod(userId, method) {
    return findExpenses(userId, "payment_method = $2", [method]);
}

function getExpensesByDate(userId, date) {
    return findExpenses(userId, "to_char(date, 'YYYY-MM-DD') = $2", [date]);
}

// Search expenses by title with case-insensitive partial matching.
// strpos treats % and _ as ordinary characters, unlike LIKE.
function searchExpensesByTitle(userId, title) {
    return findExpenses(userId, "strpos(lower(title), lower($2)) > 0", [title]);
}

async function getSummary(userId) {
    const { rows } = await db.query(
        `select coalesce(sum(amount), 0)::float8 as "totalExpenses",
                count(*)::int as "numberOfTransactions",
                coalesce(avg(amount), 0)::float8 as "averageExpense"
         from expenses where user_id = $1`,
        [userId]
    );
    const { rows: highest } = await db.query(
        `select ${COLUMNS} from expenses where user_id = $1 order by expenses.amount desc, expenses.id limit 1`,
        [userId]
    );
    return { ...rows[0], highestExpense: highest[0] || null };
}

/** One row per month, category and payment method, for the trends page. */
async function getTrends(userId) {
    const { rows } = await db.query(
        `select to_char(date, 'YYYY-MM') as month,
                category,
                payment_method as "paymentMethod",
                sum(amount)::float8 as amount,
                count(*)::int as entries
         from expenses where user_id = $1
         group by 1, 2, 3 order by 1, 2, 3`,
        [userId]
    );
    return rows;
}

async function addExpense(userId, { title, amount, category, paymentMethod, date }) {
    const { rows } = await db.query(
        `insert into expenses (user_id, title, amount, category, payment_method, date)
         values ($1, $2, $3, $4, $5, $6) returning ${COLUMNS}`,
        [userId, title, amount, category, paymentMethod, date]
    );
    return rows[0];
}

async function updateExpense(userId, id, { title, amount, category, paymentMethod, date }) {
    const { rows } = await db.query(
        `update expenses set title = $3, amount = $4, category = $5, payment_method = $6, date = $7
         where user_id = $1 and expenses.id::text = $2 returning ${COLUMNS}`,
        [userId, id, title, amount, category, paymentMethod, date]
    );
    return rows[0] || null;
}

async function deleteExpense(userId, id) {
    const { rows } = await db.query(
        `delete from expenses where user_id = $1 and expenses.id::text = $2 returning ${COLUMNS}`,
        [userId, id]
    );
    return rows[0] || null;
}

module.exports = {
    getAllExpenses,
    getExpenseById,
    getExpensesByCategory,
    getExpensesByPaymentMethod,
    getExpensesByDate,
    searchExpensesByTitle,
    getSummary,
    getTrends,
    addExpense,
    updateExpense,
    deleteExpense
};
