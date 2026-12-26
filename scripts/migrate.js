// npm run migrate: creates the tables in the database that .env points to.
const db = require("../db");
const migrate = require("../db/migrate");

migrate()
    .then(() => console.log("Database is up to date"))
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => db.close());
