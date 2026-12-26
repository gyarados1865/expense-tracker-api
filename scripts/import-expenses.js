// npm run import -- you@example.com
// Copies the expenses from the old data/expenses.json into that account's
// book. Entries the book already has are skipped, so running it twice is safe.

const fs = require("fs");
const path = require("path");
const db = require("../db");

async function importExpenses(email) {
    if (!email) throw new Error("Say whose book to use: npm run import -- you@example.com");

    const { rows: users } = await db.query('select id from "user" where email = $1', [email.toLowerCase()]);
    if (!users.length) throw new Error(`No account with the email ${email}. Sign up first`);

    const file = path.join(__dirname, "..", "data", "expenses.json");
    const expenses = JSON.parse(fs.readFileSync(file, "utf8"));
    let added = 0;
    for (const { title, amount, category, paymentMethod, date } of expenses) {
        const { rows } = await db.query(
            `insert into expenses (user_id, title, amount, category, payment_method, date)
             select $1, $2::text, $3::numeric, $4::text, $5::text, $6::date
             where not exists (
                 select 1 from expenses
                 where user_id = $1 and title = $2::text and amount = $3::numeric and category = $4::text
                   and payment_method = $5::text and date = $6::date)
             returning id`,
            [users[0].id, title, amount, category, paymentMethod, date]
        );
        added += rows.length;
    }
    console.log(`Added ${added} of ${expenses.length} expenses`);
}

importExpenses(process.argv[2])
    .catch((err) => {
        console.error(err.message);
        process.exitCode = 1;
    })
    .finally(() => db.close());
