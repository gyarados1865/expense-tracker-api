// Money and dates, written the same way as on the website.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function roundMoney(amount) {
  return Math.round((Number(amount) || 0) * 100) / 100;
}

export function sumAmounts(items) {
  return roundMoney(items.reduce((sum, item) => sum + item.amount, 0));
}

/** Decimals only appear when an amount has them. */
export function formatNumber(amount) {
  const value = roundMoney(amount);
  const [whole, decimals] = Math.abs(value).toFixed(Number.isInteger(value) ? 0 : 2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${value < 0 ? "-" : ""}${grouped}${decimals ? `.${decimals}` : ""}`;
}

export function formatMoney(amount) {
  return `Rs ${formatNumber(amount)}`;
}

export function countOf(count, one, many) {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

export const countEntries = (count) => countOf(count, "entry", "entries");

// Expenses store plain YYYY-MM-DD strings. They are read as local dates, never
// through toISOString(), which shifts the day for anyone ahead of UTC.

export function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toIsoDate(date) === iso ? date : null;
}

export const monthKeyOf = (iso) => iso.slice(0, 7);
export const currentMonthKey = () => monthKeyOf(toIsoDate(new Date()));

export function shiftMonth(monthKey, by) {
  const [year, month] = monthKey.split("-").map(Number);
  return monthKeyOf(toIsoDate(new Date(year, month - 1 + by, 1)));
}

export const monthName = (monthKey) => MONTHS[Number(monthKey.slice(5, 7)) - 1];
export const shortMonth = (monthKey) => monthName(monthKey).slice(0, 3);
export const monthTitle = (monthKey) => `${monthName(monthKey)} ${monthKey.slice(0, 4)}`;

/** A moment in time, like when someone joined, as "22 Jul 2026". */
export function formatInstant(instant) {
  const date = new Date(instant);
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

/** "22 July" */
export const dayName = (iso) => `${Number(iso.slice(8))} ${monthName(iso)}`;

export function daysAgo(count) {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return toIsoDate(date);
}

/** "Wed 22 July", with the year when asked for it. */
export function dayTitle(iso, withYear = false) {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  const title = `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return withYear ? `${title} ${date.getFullYear()}` : title;
}
