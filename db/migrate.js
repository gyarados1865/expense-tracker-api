// Creates the tables. Safe to run again: it only adds what is missing.

const db = require("./index");

const EXPENSES_TABLE = `
    create table if not exists expenses (
        id bigint generated always as identity primary key,
        user_id text not null references "user" (id) on delete cascade,
        title text not null,
        amount numeric(14, 2) not null check (amount > 0),
        category text not null,
        payment_method text not null,
        date date not null,
        created_at timestamptz not null default now()
    )`;

const EXPENSES_INDEX = "create index if not exists expenses_user_date on expenses (user_id, date)";

const BUDGETS_TABLE = `
    create table if not exists budgets (
        user_id text primary key references "user" (id) on delete cascade,
        amount numeric(14, 2) not null check (amount > 0),
        updated_at timestamptz not null default now()
    )`;

// The codes sent in the last hour. Older rows are removed as new ones come in.
const SENT_CODES_TABLE = `
    create table if not exists sent_codes (
        email text not null,
        visitor text,
        sent_at timestamptz not null default now()
    )`;

async function migrate() {
    const { getMigrations } = await import("better-auth/db/migration");
    const { auth } = await import("../lib/auth.mjs");
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations(); // user, session, account, verification, rateLimit
    await db.query(EXPENSES_TABLE);
    await db.query(EXPENSES_INDEX);
    await db.query(BUDGETS_TABLE);
    await db.query(SENT_CODES_TABLE);
}

module.exports = migrate;
