const db = require("../db");
const { REPORT_TIME_ZONE } = require("../config/constants");
const { isOwner, roleOf } = require("../lib/roles");

// Admins get totals per user. Titles, categories and dates of single
// expenses are never selected here.

const USERS = `
    select u.id, u.name, u.email, u.role, u."emailVerified",
           coalesce(u.blocked, false) as blocked,
           u."createdAt" as "joinedAt",
           greatest(e.last_added, s.last_seen) as "lastActiveAt",
           coalesce(e.entries, 0)::int as entries,
           coalesce(e.total, 0)::float8 as total
    from "user" u
    left join (
        select user_id, count(*) as entries, sum(amount) as total, max(created_at) as last_added
        from expenses group by user_id
    ) e on e.user_id = u.id
    left join (
        select "userId", max("updatedAt") as last_seen from session group by "userId"
    ) s on s."userId" = u.id`;

function toPublicUser({ role, emailVerified, ...user }) {
    const identity = { email: user.email, role, emailVerified };
    return { ...user, confirmed: emailVerified, role: roleOf(identity), isOwner: isOwner(identity) };
}

async function getUsers() {
    const { rows } = await db.query(`${USERS} order by u."createdAt" desc`);
    return rows.map(toPublicUser);
}

async function getUser(id) {
    const { rows } = await db.query(`${USERS} where u.id = $1`, [id]);
    return rows[0] ? toPublicUser(rows[0]) : null;
}

async function setRole(id, role) {
    await db.query('update "user" set role = $2 where id = $1', [id, role]);
}

async function setBlocked(id, blocked) {
    await db.query('update "user" set blocked = $2 where id = $1', [id, blocked]);
    if (blocked) {
        await db.query('delete from session where "userId" = $1', [id]);
    }
}

/** Figures for all users together, and one line per month for the last two years. */
async function getActivity() {
    const [totals, months] = await Promise.all([
        db.query(`
            select count(*) filter (where "emailVerified")::int as users,
                   count(*) filter (where not "emailVerified")::int as unconfirmed,
                   (select count(*)::int from expenses) as entries,
                   (select coalesce(sum(amount), 0)::float8 from expenses) as amount
            from "user"`),
        db.query(`
            with months as (
                select generate_series(this_month - interval '23 months', this_month, interval '1 month') as month
                from (select date_trunc('month', now() at time zone $1) as this_month) as calendar
            ), joined as (
                select date_trunc('month', "createdAt" at time zone $1) as month, count(*) as signups
                from "user" where "emailVerified" group by 1
            ), added as (
                select date_trunc('month', created_at at time zone $1) as month,
                       count(distinct user_id) as active, count(*) as entries, sum(amount) as amount
                from expenses group by 1
            )
            select to_char(months.month, 'YYYY-MM') as month,
                   coalesce(signups, 0)::int as signups,
                   coalesce(active, 0)::int as active,
                   coalesce(entries, 0)::int as entries,
                   coalesce(amount, 0)::float8 as amount
            from months
            left join joined on joined.month = months.month
            left join added on added.month = months.month
            order by months.month`, [REPORT_TIME_ZONE])
    ]);
    return { totals: totals.rows[0], months: months.rows };
}

module.exports = { getUsers, getUser, setRole, setBlocked, getActivity };
