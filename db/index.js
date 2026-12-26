// One Postgres connection for the whole app.
// With DATABASE_URL set it is Neon. Without it, PGlite runs a real Postgres
// inside this process and keeps its files in data/local-db.

const path = require("path");
const env = require("../config/env");

function connectToNeon() {
    const { Pool } = require("pg");
    const pool = new Pool({
        connectionString: env.databaseUrl,
        max: 5,
        idleTimeoutMillis: 10000, // let Neon go to sleep when nobody is using it
        connectionTimeoutMillis: 15000 // and give it time to wake up again
    });
    // Neon closes idle connections. Without a listener that would crash the app.
    pool.on("error", (err) => console.error("Database connection closed:", err.message));

    return {
        query: (text, params) => pool.query(text, params),
        authDatabase: pool,
        close: () => pool.end()
    };
}

function openLocalDatabase() {
    const { PGlite } = require("@electric-sql/pglite");
    const { PGliteDialect } = require("kysely");
    const pglite = new PGlite(process.env.LOCAL_DB_DIR || path.join(__dirname, "..", "data", "local-db"));

    return {
        query: (text, params) => pglite.query(text, params),
        authDatabase: { dialect: new PGliteDialect({ pglite }), type: "postgres" },
        close: () => pglite.close()
    };
}

module.exports = env.databaseUrl ? connectToNeon() : openLocalDatabase();
