/**
 * trends.js
 * Spending over months, by category and payment method. Everything on the
 * page is worked out from one reply: GET /api/expenses/trends.
 */

const state = {
  rows: [], // { month, category, paymentMethod, amount, entries }
  months: 6,
  selected: null, // { field: "category" | "paymentMethod", name }
};

const isSelected = (row) => !state.selected || row[state.selected.field] === state.selected.name;
const sum = (rows, key = "amount") => roundMoney(rows.reduce((total, row) => total + row[key], 0));

/** Month keys of the range that ends `skip` months ago, oldest first. */
function monthsBack(count, skip = 0) {
  const last = shiftMonth(currentMonthKey(), -skip);
  return Array.from({ length: count }, (_, index) => shiftMonth(last, index - count + 1));
}

function rowsIn(months) {
  return state.rows.filter((row) => row.month >= months[0] && row.month <= months[months.length - 1]);
}

function changeText(now, before) {
  const difference = roundMoney(now - before);
  if (!difference) return "No change";
  return `${formatMoney(Math.abs(difference))} ${difference > 0 ? "more" : "less"}`;
}

function rankedTotals(field, rows, earlierRows) {
  const totals = new Map();
  for (const row of rows) totals.set(row[field], (totals.get(row[field]) || 0) + row.amount);
  return [...totals]
    .map(([name, value]) => {
      const before = sum(earlierRows.filter((row) => row[field] === name));
      return { name, value: roundMoney(value), note: before ? changeText(value, before) : "", hasDot: field === "category" };
    })
    .sort((a, b) => b.value - a.value);
}

function select(field, name) {
  const isSame = state.selected?.field === field && state.selected.name === name;
  state.selected = isSame ? null : { field, name };
  render();
}

function render() {
  const months = monthsBack(state.months);
  const rows = rowsIn(months);
  const earlierRows = rowsIn(monthsBack(state.months, state.months));
  const chosen = rows.filter(isSelected);
  const name = state.selected?.name;

  document.querySelectorAll("[data-months]").forEach((control) => {
    control.setAttribute("aria-pressed", String(Number(control.dataset.months) === state.months));
  });

  const total = sum(chosen);
  const before = sum(earlierRows.filter(isSelected));
  byId("totalLabel").textContent = name
    ? `Spent on ${name} in ${state.months} months`
    : `Spent in ${state.months} months`;
  if (state.selected?.field === "paymentMethod") {
    byId("totalLabel").textContent = `Paid by ${name.toLowerCase()} in ${state.months} months`;
  }
  tweenFigure(byId("total"), total);
  const earlier = `the ${state.months} months before`;
  byId("totalNote").textContent = !before
    ? `Nothing recorded in ${earlier}`
    : total === before ? `Same as ${earlier}` : `${changeText(total, before)} than ${earlier}`;

  byId("legend").hidden = !name;
  byId("legendName").textContent = name || "";
  byId("clearSelection").hidden = !name;

  renderBarChart(byId("chart"), {
    bars: months.map((month) => {
      const inMonth = rows.filter((row) => row.month === month);
      return {
        key: month,
        tick: parseIsoDate(`${month}-01`).toLocaleDateString(DATE_LOCALE, { month: "short" }),
        name: monthTitle(month),
        value: sum(inMonth),
        count: sum(inMonth, "entries"),
        part: sum(inMonth.filter(isSelected)),
      };
    }),
    highlight: name,
    emptyText: `No entries in the last ${state.months} months`,
    onSelect: (month) => window.location.assign(`/?month=${month}`),
  });

  for (const [listId, field] of [["categories", "category"], ["methods", "paymentMethod"]]) {
    renderCategories(byId(listId), {
      totals: rankedTotals(field, rows, earlierRows),
      selected: state.selected?.field === field ? name : null,
      onSelect: (item) => select(field, item),
    });
  }
  renderTable(months, chosen);
}

/** The same figures as the chart, as a table. */
function renderTable(months, chosen) {
  const lines = months.map((month) => {
    const inMonth = chosen.filter((row) => row.month === month);
    return { month, amount: sum(inMonth), entries: sum(inMonth, "entries") };
  });
  byId("tableTitle").textContent = state.selected ? `${state.selected.name} by month` : "Month by month";
  byId("tableBody").replaceChildren(
    ...lines.map(({ month, amount, entries }, index) => {
      const previous = lines[index - 1];
      return h("tr", {},
        h("th", { scope: "row" }, h("a", { href: `/?month=${month}` }, monthTitle(month))),
        h("td", {}, entries ? countEntries(entries) : h("span", { class: "quiet" }, "No entries")),
        h("td", { class: "col-change" }, previous && (amount || previous.amount) ? changeText(amount, previous.amount) : ""),
        h("td", { class: "col-number" }, formatNumber(amount)));
    }).reverse()
  );
}

async function load() {
  try {
    state.rows = await ExpenseAPI.getTrends();
    byId("loadError").hidden = true;
    byId("content").hidden = false;
    render();
  } catch (error) {
    byId("content").hidden = true;
    byId("loadError").hidden = false;
    byId("loadError").replaceChildren(...emptyMessage(null,
      error.isNetworkError ? "Can't reach the server" : "Couldn't load your trends",
      error.isNetworkError ? "Check your connection, then try again" : error.message,
      button("Try again", load)));
  }
}

async function init() {
  document.querySelectorAll("[data-months]").forEach((control) => {
    control.addEventListener("click", () => {
      state.months = Number(control.dataset.months);
      // Something chosen in a longer range may not appear in this one.
      const names = rowsIn(monthsBack(state.months)).filter(isSelected);
      if (!names.length) state.selected = null;
      render();
    });
  });
  byId("clearSelection").addEventListener("click", () => {
    state.selected = null;
    render();
  });
  await showTopbar();
  await load();
}

init().catch(() => load());
