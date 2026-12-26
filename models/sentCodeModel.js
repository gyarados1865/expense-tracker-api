const db = require("../db");
const { CODES_PER_HOUR } = require("../config/constants");

/**
 * Notes one more code for this address. Answers false, and notes nothing, when
 * the address or the visitor asking for it already had enough in the last hour.
 */
async function allowCode(email, visitor) {
    await db.query("delete from sent_codes where sent_at < now() - interval '1 hour'");
    const { rows } = await db.query(
        `insert into sent_codes (email, visitor)
         select $1::text, $2::text
         where (select count(*) from sent_codes where email = $1::text) < $3::int
           and (select count(*) from sent_codes where visitor = $2::text) < $4::int
         returning email`,
        [email.toLowerCase(), visitor, CODES_PER_HOUR.address, CODES_PER_HOUR.visitor]
    );
    return rows.length > 0;
}

module.exports = { allowCode };
