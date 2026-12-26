/**
 * format.js
 * Money, date and DOM helpers shared by the other scripts.
 */

const CURRENCY = "Rs";
const DATE_LOCALE = "en-GB";

// ---------------------------------------------------------------- money

function roundMoney(amount) {
  return Math.round((Number(amount) || 0) * 100) / 100;
}

function sumAmounts(expenses) {
  return roundMoney(expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0));
}

/** Decimals only appear when an amount has them, unless `decimals` forces a count. */
function formatNumber(amount, decimals) {
  const value = roundMoney(amount);
  const digits = decimals ?? (Number.isInteger(value) ? 0 : 2);
  return value.toLocaleString("en-PK", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function formatMoney(amount, decimals) {
  return `${CURRENCY} ${formatNumber(amount, decimals)}`;
}

// ---------------------------------------------------------------- dates
// Expenses store plain YYYY-MM-DD strings. They are read as local dates, never
// through toISOString(), which shifts the day for anyone ahead of UTC.

function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseIsoDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toIsoDate(date) === iso ? date : null;
}

/** "2026-07" for a real date, null for one the calendar does not have. */
function monthKeyOf(iso) {
  return parseIsoDate(iso) ? iso.slice(0, 7) : null;
}

function currentMonthKey() {
  return toIsoDate(new Date()).slice(0, 7);
}

function shiftMonth(monthKey, by) {
  const [year, month] = monthKey.split("-").map(Number);
  return toIsoDate(new Date(year, month - 1 + by, 1)).slice(0, 7);
}

function monthName(monthKey) {
  return parseIsoDate(`${monthKey}-01`).toLocaleDateString(DATE_LOCALE, { month: "long" });
}

function monthTitle(monthKey) {
  return `${monthName(monthKey)} ${monthKey.slice(0, 4)}`;
}

/** Formats a stored date, or returns it untouched if it is not a real one. */
function formatDate(iso, options) {
  const date = parseIsoDate(iso);
  return date ? date.toLocaleDateString(DATE_LOCALE, options) : String(iso);
}

/** A moment the server recorded, such as a sign-up, as a local date. */
function formatInstant(instant) {
  return new Date(instant).toLocaleDateString(DATE_LOCALE, { day: "numeric", month: "short", year: "numeric" });
}

// ---------------------------------------------------------------- words

function countOf(count, one, many) {
  return `${count.toLocaleString("en-PK")} ${count === 1 ? one : many}`;
}

function countEntries(count) {
  return countOf(count, "entry", "entries");
}

// ---------------------------------------------------------------- DOM

/**
 * Creates an element. Strings become text nodes, so expense titles and
 * categories can never be read as HTML.
 */
function h(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}

function icon(name) {
  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svgNs, "use");
  use.setAttribute("href", `/icons.svg#i-${name}`);
  svg.append(use);
  return svg;
}

function logo() {
  const node = icon("");
  node.setAttribute("class", "logo");
  node.setAttribute("viewBox", "0 0 3142 531");
  node.firstChild.setAttribute("href", "/icons.svg#logo");
  return node;
}
