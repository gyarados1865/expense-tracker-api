/**
 * app.js
 * The home page: a month or all time at a glance, and the list of expenses.
 * Talks to the backend only through ExpenseAPI and BudgetAPI (api.js).
 */

const SEARCH_DELAY_MS = 250;
const SUGGESTED_CATEGORIES = [
  "Food", "Transport", "Utilities", "Entertainment", "Health", "Shopping", "Rent", "Other",
];
const PAYMENT_ICONS = { Cash: "banknote", Card: "credit-card", "Bank Transfer": "landmark", Online: "smartphone" };
const TILES = 4;
const PICKS = 8;

const wallet = createWallet(byId("wallet"));

const el = {
  hero: byId("hero"),
  periodTitle: byId("periodTitle"),
  prevMonthBtn: byId("prevMonthBtn"),
  nextMonthBtn: byId("nextMonthBtn"),
  periodMonthBtn: byId("periodMonthBtn"),
  periodAllBtn: byId("periodAllBtn"),

  totalLabel: byId("totalLabel"),
  statTotal: byId("statTotal"),
  totalNote: byId("totalNote"),
  statCount: byId("statCount"),
  statAvg: byId("statAvg"),
  statHigh: byId("statHigh"),
  lastLineLabel: byId("lastLineLabel"),
  lastLineValue: byId("lastLineValue"),

  budget: byId("budget"),
  budgetPercent: byId("budgetPercent"),
  budgetText: byId("budgetText"),
  budgetBtn: byId("budgetBtn"),
  budgetBar: byId("budgetBar"),
  budgetFill: byId("budgetFill"),
  budgetToday: byId("budgetToday"),
  budgetLeft: byId("budgetLeft"),
  budgetDaily: byId("budgetDaily"),

  tiles: byId("tiles"),
  calendarCard: byId("calendarCard"),
  calendar: byId("calendar"),
  calendarNote: byId("calendarNote"),
  dayPanel: byId("dayPanel"),

  gauge: byId("gauge"),
  gaugeNote: byId("gaugeNote"),
  gaugeFigure: byId("gaugeFigure"),
  switcher: byId("switcher"),
  categoryBtn: byId("categoryBtn"),
  prevCategoryBtn: byId("prevCategoryBtn"),
  nextCategoryBtn: byId("nextCategoryBtn"),

  chartTitle: byId("chartTitle"),
  chart: byId("chart"),

  expensesTitle: byId("expensesTitle"),
  filters: byId("filters"),
  fSearch: byId("fSearch"),
  categoryChips: byId("categoryChips"),
  fPayment: byId("fPayment"),
  fDate: byId("fDate"),
  clearFiltersBtn: byId("clearFiltersBtn"),

  ledger: byId("ledger"),
  ledgerEmpty: byId("ledgerEmpty"),
  pagination: byId("pagination"),
  pageLimit: byId("pageLimit"),
  pageInfo: byId("pageInfo"),
  prevPageBtn: byId("prevPageBtn"),
  nextPageBtn: byId("nextPageBtn"),

  expenseDialog: byId("expenseDialog"),
  dialogTitle: byId("dialogTitle"),
  expenseForm: byId("expenseForm"),
  expenseId: byId("expenseId"),
  inpTitle: byId("inpTitle"),
  inpAmount: byId("inpAmount"),
  inpDate: byId("inpDate"),
  inpCategory: byId("inpCategory"),
  categoryPicks: byId("categoryPicks"),
  paymentPicks: byId("paymentPicks"),
  formError: byId("formError"),
  submitFormBtn: byId("submitFormBtn"),

  budgetDialog: byId("budgetDialog"),
  budgetForm: byId("budgetForm"),
  inpBudget: byId("inpBudget"),
  budgetSlider: byId("budgetSlider"),
  budgetPicks: byId("budgetPicks"),
  budgetPreview: byId("budgetPreview"),
  budgetError: byId("budgetError"),
  removeBudgetBtn: byId("removeBudgetBtn"),
  saveBudgetBtn: byId("saveBudgetBtn"),

  deleteDialog: byId("deleteDialog"),
  deleteTitle: byId("deleteTitle"),
  deleteText: byId("deleteText"),
  deleteError: byId("deleteError"),
  confirmDeleteBtn: byId("confirmDeleteBtn"),
};

const state = {
  expenses: [], // newest first
  summary: null, // all-time figures from GET /expenses/summary
  budget: null, // the amount for a month, or null
  loaded: false,
  loadError: null,

  period: "month", // "month" or "all"
  monthKey: currentMonthKey(),
  day: null, // the day chosen in the calendar
  category: null, // the one the gauge shows

  filters: { search: "", category: "", payment: "", date: "" },
  matches: null, // ids that pass every filter, or null when no filter is set
  filterError: null,

  page: 1,
  limit: 25,
  changedId: null, // row to highlight after it was added or edited
  deleting: null,
};

// ------------------------------------------------------------ derived data

function hasFilters() {
  return Object.values(state.filters).some(Boolean);
}

function expensesInMonth(monthKey) {
  return state.expenses.filter((expense) => monthKeyOf(expense.date) === monthKey);
}

function periodExpenses() {
  return state.period === "all" ? state.expenses : expensesInMonth(state.monthKey);
}

function visibleExpenses() {
  const inPeriod = periodExpenses();
  return state.matches ? inPeriod.filter((expense) => state.matches.has(expense.id)) : inPeriod;
}

/** The months the arrows can reach: the first one with an entry up to this month. */
function monthRange() {
  const months = state.expenses.map((expense) => monthKeyOf(expense.date)).filter(Boolean).sort();
  const current = currentMonthKey();
  const first = months[0] || current;
  const last = months[months.length - 1] || current;
  return { first: first < current ? first : current, last: last > current ? last : current };
}

function periodName() {
  return state.period === "all" ? "all time" : monthTitle(state.monthKey);
}

/** [{ name, value, count }] for each category, highest first. */
function categoryTotals(expenses) {
  const totals = new Map();
  for (const expense of expenses) {
    const name = String(expense.category);
    const { value, count } = totals.get(name) || { value: 0, count: 0 };
    totals.set(name, { value: roundMoney(value + expense.amount), count: count + 1 });
  }
  return [...totals].map(([name, total]) => ({ name, ...total })).sort((a, b) => b.value - a.value);
}

/** Those used most often first, then the suggestions. */
function favouriteCategories() {
  const uses = new Map();
  for (const { category } of state.expenses) uses.set(String(category), (uses.get(String(category)) || 0) + 1);
  const used = [...uses].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  return [...new Set([...used, ...SUGGESTED_CATEGORIES])];
}

function knownCategories() {
  const used = state.expenses.map((expense) => String(expense.category));
  return [...new Set(used)].sort((a, b) => a.localeCompare(b));
}

// ------------------------------------------------------------ loading

function newestFirst(expenses) {
  // The API lists later entries last, so reversing first puts the most recently
  // added on top within a day. The sort is stable and keeps that.
  return [...expenses].reverse().sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

async function loadExpenses() {
  try {
    const [expenses, summary, budget] = await Promise.all([ExpenseAPI.getAll(), ExpenseAPI.getSummary(), BudgetAPI.get()]);
    const isFirstLoad = !state.loaded;
    state.expenses = newestFirst(expenses);
    state.summary = summary;
    state.budget = budget.amount;
    state.loaded = true;
    state.loadError = null;

    if (isFirstLoad) {
      const latest = state.expenses.map((expense) => monthKeyOf(expense.date)).find(Boolean);
      if (latest) state.monthKey = latest;
      // The trends page links to a month with /?month=2026-07
      const asked = new URLSearchParams(window.location.search).get("month");
      const { first, last } = monthRange();
      if (monthKeyOf(`${asked}-01`) && asked >= first && asked <= last) state.monthKey = asked;
    }
    if (state.filters.category && !knownCategories().includes(state.filters.category)) {
      state.filters.category = "";
    }
    await loadMatches();
  } catch (err) {
    state.loadError = err;
  }
}

/**
 * The API filters by one thing at a time, so ask it once per active filter
 * and keep the expenses that appear in every answer.
 */
async function fetchMatches({ search, category, payment, date }) {
  const requests = [];
  if (search === "." || search === "..") {
    // A URL reads these as folder steps, so they can't be sent as a search.
    requests.push(state.expenses.filter((expense) => String(expense.title).includes(search)));
  } else if (search) {
    requests.push(ExpenseAPI.searchByTitle(search));
  }
  if (category) requests.push(ExpenseAPI.getByCategory(category));
  if (payment) requests.push(ExpenseAPI.getByPaymentMethod(payment));
  if (date) requests.push(ExpenseAPI.getByDate(date));

  const idSets = (await Promise.all(requests)).map((found) => new Set(found.map((expense) => expense.id)));
  return new Set([...idSets[0]].filter((id) => idSets.every((ids) => ids.has(id))));
}

let latestMatchRequest = 0;

/** Returns false when a newer filter change has already replaced this one. */
async function loadMatches() {
  const request = ++latestMatchRequest;
  let matches = null;
  let error = null;

  if (hasFilters()) {
    try {
      matches = await fetchMatches({ ...state.filters });
    } catch (err) {
      error = err;
    }
  }

  if (request !== latestMatchRequest) return false;
  state.matches = matches;
  state.filterError = error;
  return true;
}

// ------------------------------------------------------------ overview

function renderPeriod() {
  const isMonth = state.period === "month";
  el.periodTitle.replaceChildren(
    ...(isMonth
      ? [`${monthName(state.monthKey)} `, h("span", { class: "quiet" }, state.monthKey.slice(0, 4))]
      : ["All time"])
  );
  el.periodMonthBtn.setAttribute("aria-pressed", String(isMonth));
  el.periodAllBtn.setAttribute("aria-pressed", String(!isMonth));

  const { first, last } = monthRange();
  el.prevMonthBtn.hidden = el.nextMonthBtn.hidden = !isMonth;
  el.prevMonthBtn.disabled = state.monthKey <= first;
  el.nextMonthBtn.disabled = state.monthKey >= last;
}

function renderAccount() {
  const expenses = periodExpenses();
  const total = sumAmounts(expenses);
  const isMonth = state.period === "month";

  el.totalLabel.textContent = isMonth ? `Spent in ${monthName(state.monthKey)}` : "Spent in total";
  tweenFigure(el.statTotal, total);

  if (isMonth) {
    const previousKey = shiftMonth(state.monthKey, -1);
    const previous = expensesInMonth(previousKey);
    el.totalNote.textContent = previous.length
      ? `${monthName(previousKey)} was ${formatMoney(sumAmounts(previous))}`
      : `No entries in ${monthName(previousKey)}`;
  } else {
    const months = new Set(expenses.map((expense) => monthKeyOf(expense.date)).filter(Boolean)).size;
    el.totalNote.textContent = months ? `Across ${months} ${months === 1 ? "month" : "months"}` : "No entries yet";
  }

  el.statCount.textContent = expenses.length.toLocaleString("en-PK");
  el.statAvg.textContent = formatMoney(expenses.length ? Math.round(total / expenses.length) : 0);

  if (expenses.length) {
    const highest = expenses.reduce((max, expense) => (expense.amount > max.amount ? expense : max));
    el.statHigh.replaceChildren(
      h("span", { class: "quiet truncate", title: highest.title }, String(highest.title)),
      ` ${formatMoney(highest.amount)}`
    );
  } else {
    el.statHigh.textContent = "None";
  }

  if (isMonth) {
    el.lastLineLabel.textContent = "All time";
    el.lastLineValue.textContent = formatMoney(state.summary?.totalExpenses);
  } else {
    const firstDate = expenses.map((expense) => expense.date).filter(parseIsoDate).sort()[0];
    el.lastLineLabel.textContent = "First entry";
    el.lastLineValue.textContent = firstDate
      ? formatDate(firstDate, { day: "numeric", month: "short", year: "numeric" })
      : "None";
  }
}

function renderBudget() {
  const isMonth = state.period === "month";
  el.budget.hidden = !isMonth || !state.loaded;
  if (el.budget.hidden) return;

  const hasBudget = state.budget !== null;
  el.budget.classList.toggle("has-none", !hasBudget);
  el.budgetBtn.replaceChildren(hasBudget ? "Edit" : "Set a budget");
  el.budgetBtn.setAttribute("aria-label", hasBudget ? "Edit budget" : "Set a budget");
  el.budgetPercent.hidden = !hasBudget;
  if (!hasBudget) {
    el.budgetText.textContent = "How much do you want to spend in a month?";
    el.budgetFill.style.width = "0%";
    el.budgetToday.hidden = true;
    el.budgetBar.setAttribute("aria-label", "No budget set");
    el.budgetLeft.textContent = "";
    el.budgetDaily.textContent = "";
    return;
  }

  const status = budgetStatus(state.budget, sumAmounts(expensesInMonth(state.monthKey)), state.monthKey, toIsoDate(new Date()));
  tweenFigure(el.budgetPercent, status.percent, (value) => `${formatNumber(value)}%`);
  el.budgetText.textContent = `of ${formatMoney(state.budget)}`;
  // Past the budget, the bar stands for all that was spent and shows the excess striped.
  el.budget.classList.toggle("is-over", status.isOver);
  el.budgetFill.style.width = `${status.isOver ? (100 / status.percent) * 100 : status.percent}%`;
  el.budgetToday.hidden = status.monthPercent === null || status.isOver;
  // Near either end the label would be cut off, so it stops short of them.
  el.budgetToday.style.left = `clamp(36px, ${status.monthPercent}%, 100% - 36px)`;
  el.budgetToday.classList.toggle("on-fill", status.monthPercent < status.percent);
  el.budgetBar.setAttribute("aria-label", `${status.percent}% of the budget used`);
  el.budgetLeft.textContent = status.isOver ? `${formatMoney(-status.left)} over budget` : `${formatMoney(status.left)} left`;
  el.budgetDaily.textContent = !status.perDay ? ""
    : status.daysLeft === 1 ? "Last day of the month"
    : `${formatMoney(status.perDay)} a day for ${status.daysLeft} days`;
}

/** Shortcuts for adding to the categories with the most spending in the period. */
function renderTiles() {
  const totals = categoryTotals(periodExpenses());
  const names = [...new Set([...totals.map(({ name }) => name), ...favouriteCategories()])].slice(0, TILES);
  el.tiles.replaceChildren(...names.map((name, index) => {
    const total = totals.find((item) => item.name === name);
    return h("button", {
      type: "button", class: index === 0 && total ? "tile is-top" : "tile", style: `--i:${index}`,
      "aria-label": `Add to ${name}`, onclick: () => openExpenseDialog(null, { category: name }),
    },
      h("span", { class: "tile-head" }, categoryIcon(name), h("span", { class: "round-icon tile-add" }, icon("plus"))),
      h("span", { class: "tile-name truncate" }, name),
      h("span", { class: "tile-figure" }, total ? formatMoney(total.value) : "Nothing yet"));
  }));
}

function daysWithSpending() {
  const totals = new Map();
  for (const expense of expensesInMonth(state.monthKey)) {
    const day = totals.get(expense.date) || { value: 0, count: 0 };
    totals.set(expense.date, { value: day.value + expense.amount, count: day.count + 1 });
  }
  return totals;
}

/** A day with spending also filters the list. An empty one offers to add to it. */
function chooseDay(date) {
  const isSame = state.day === date;
  state.day = isSame ? null : date;
  return setFilters({ date: !isSame && daysWithSpending().has(date) ? date : "" });
}

function renderCalendarCard() {
  const isMonth = state.period === "month";
  el.calendarCard.hidden = !isMonth;
  byId("overview").classList.toggle("is-all-time", !isMonth);
  if (!isMonth) return;

  const days = daysWithSpending();
  renderCalendar(el.calendar, {
    monthKey: state.monthKey, days, selected: state.day, today: toIsoDate(new Date()), onSelect: chooseDay,
  });
  el.calendarNote.textContent = days.size ? `${countOf(days.size, "day", "days")} with spending` : "";
  renderDayPanel(days);
}

/** What the chosen day was spent on, or the busiest one when none is chosen. */
function renderDayPanel(days) {
  const busiest = [...days].sort((a, b) => b[1].value - a[1].value)[0]?.[0];
  const date = state.day || busiest;
  if (!date) {
    el.dayPanel.replaceChildren(h("p", { class: "note" }, "Pick a day to add an expense to it"));
    return;
  }

  const title = h("p", { class: "day-title" }, formatDate(date, { day: "numeric", month: "long" }));
  const spent = days.get(date);
  if (!spent) {
    el.dayPanel.replaceChildren(
      h("div", { class: "day-head" }, title, h("span", { class: "tag" }, "Nothing spent")),
      h("button", { type: "button", class: "btn", onclick: () => openExpenseDialog(null, { date }) }, icon("plus"), "Add to this day"));
    return;
  }

  const totals = categoryTotals(expensesInMonth(state.monthKey).filter((expense) => expense.date === date));
  const shown = totals.slice(0, 3);
  el.dayPanel.replaceChildren(
    h("div", { class: "day-head" }, title, h("span", { class: "tag" }, state.day ? countEntries(spent.count) : "Busiest day"),
      h("span", { class: "day-total-figure" }, formatMoney(spent.value))),
    ...shown.map(({ name, value }) => h("div", { class: "meter" },
      h("span", { class: "truncate" }, name),
      h("span", { class: "meter-value" }, formatNumber(value)),
      h("span", { class: "meter-bar" }, h("i", { style: `width:${(value / spent.value) * 100}%` })))),
    totals.length > shown.length ? h("p", { class: "note" }, `And ${totals.length - shown.length} more`) : "");
}

function renderGaugeCard() {
  const totals = categoryTotals(periodExpenses());
  const total = totals.reduce((sum, item) => sum + item.value, 0);
  // A category chosen in the filters is the one to show. Otherwise keep the last one, or start with the highest.
  const wanted = state.filters.category || state.category;
  const current = totals.find(({ name }) => name === wanted) || totals[0];
  state.category = current?.name || null;

  const move = (by) => {
    const index = totals.indexOf(current);
    const { name } = totals[(index + by + totals.length) % totals.length];
    state.category = name;
    if (state.filters.category) setFilters({ category: name });
    else renderGaugeCard();
  };
  renderGauge(el.gauge, {
    slices: totals, selected: state.category,
    onSelect: (name) => {
      state.category = name;
      if (state.filters.category) setFilters({ category: name });
      else renderGaugeCard();
    },
  });

  el.switcher.hidden = !current;
  el.gaugeNote.textContent = current ? `${Math.max(Math.round((current.value / total) * 100), 1)}% of spending` : "Nothing to compare yet";
  el.gaugeFigure.textContent = current ? formatMoney(current.value) : "";
  if (!current) return;
  const isFiltered = state.filters.category === current.name;
  el.categoryBtn.replaceChildren(...categoryName(current.name));
  el.categoryBtn.setAttribute("aria-pressed", String(isFiltered));
  el.categoryBtn.setAttribute("aria-label", `${current.name}, ${isFiltered ? "show every category in the list" : "show only this in the list"}`);
  el.categoryBtn.onclick = () => setFilters({ category: isFiltered ? "" : current.name });
  el.prevCategoryBtn.disabled = el.nextCategoryBtn.disabled = totals.length < 2;
  el.prevCategoryBtn.onclick = () => move(-1);
  el.nextCategoryBtn.onclick = () => move(1);
}

function dailyBars() {
  const totals = daysWithSpending();
  const [year, month] = state.monthKey.split("-").map(Number);
  const dayCount = new Date(year, month, 0).getDate();

  return Array.from({ length: dayCount }, (_, index) => {
    const date = `${state.monthKey}-${String(index + 1).padStart(2, "0")}`;
    const { value, count } = totals.get(date) || { value: 0, count: 0 };
    return {
      key: date,
      // The 1st, then every fifth day. The 30th would crowd a 31st, so it stays.
      tick: index === 0 || (index + 1) % 5 === 0 ? String(index + 1) : "",
      name: formatDate(date, { weekday: "short", day: "numeric", month: "long" }).replace(",", ""),
      value,
      count,
    };
  });
}

function monthlyBars() {
  const { first, last } = monthRange();
  const bars = [];
  for (let key = first; key <= last; key = shiftMonth(key, 1)) {
    const expenses = expensesInMonth(key);
    bars.push({
      key,
      tick: parseIsoDate(`${key}-01`).toLocaleDateString(DATE_LOCALE, { month: "short" }),
      name: monthTitle(key),
      value: sumAmounts(expenses),
      count: expenses.length,
    });
  }
  return bars.slice(-24); // two years stay readable
}

function renderChart() {
  const isMonth = state.period === "month";
  el.chartTitle.textContent = isMonth ? "Spending by day" : "Spending by month";
  renderBarChart(el.chart, {
    bars: isMonth ? dailyBars() : monthlyBars(),
    selected: isMonth ? state.filters.date : "",
    emptyText: `No entries in ${periodName()}`,
    onSelect: (key) => (isMonth ? chooseDay(key) : setPeriod("month", key)),
  });
}

// ------------------------------------------------------------ filters

function chip(label, isOn, onclick) {
  return h("button", { type: "button", class: "chip", "aria-pressed": String(isOn), onclick }, label);
}

function renderFilters() {
  const { search, category, payment, date } = state.filters;
  const totals = categoryTotals(periodExpenses()).map(({ name }) => name);
  // The chosen category stays on show in a month that has none of it.
  const names = [...new Set([...totals, ...(category ? [category] : [])])];
  const focused = el.categoryChips.contains(document.activeElement) ? document.activeElement.textContent : null;
  el.categoryChips.replaceChildren(...(names.length > 1 || category ? [
    chip("All", !category, () => setFilters({ category: "" })),
    ...names.map((name) => chip(categoryName(name), name === category, () => setFilters({ category: name === category ? "" : name }))),
  ] : []));
  if (focused) [...el.categoryChips.children].find((item) => item.textContent === focused)?.focus();
  el.fPayment.value = payment;
  el.fDate.value = date;
  if (el.fSearch.value.trim() !== search) el.fSearch.value = search;
  el.clearFiltersBtn.hidden = !hasFilters();
}

async function setFilters(changes) {
  Object.assign(state.filters, changes);
  state.page = 1;
  // A date in another month would match nothing, so go to its month.
  const dateMonth = monthKeyOf(changes.date || "");
  if (dateMonth) {
    state.monthKey = dateMonth;
    state.day = changes.date;
  }
  renderFilters();
  if (await loadMatches()) render();
}

function clearFilters() {
  el.fSearch.value = "";
  state.day = null;
  return setFilters({ search: "", category: "", payment: "", date: "" });
}

function setPeriod(period, monthKey = state.monthKey) {
  state.period = period;
  state.monthKey = monthKey;
  state.page = 1;
  if (monthKeyOf(state.day || "") !== monthKey || period === "all") state.day = null;
  // The date filter belongs to one month, so it can't follow to another.
  if (state.filters.date && monthKeyOf(state.filters.date) !== monthKey) {
    return setFilters({ date: "" });
  }
  return render();
}

// ------------------------------------------------------------ ledger

function rowActions(expense) {
  return h("div", { class: "row-actions" },
    h("button", {
      type: "button", class: "btn btn-icon",
      "data-action": "edit", "data-id": expense.id, "aria-label": `Edit ${expense.title}`,
    }, icon("edit")),
    h("button", {
      type: "button", class: "btn btn-icon",
      "data-action": "delete", "data-id": expense.id, "aria-label": `Delete ${expense.title}`,
    }, icon("delete"))
  );
}

function dateCell(date, rowCount, dayExpenses) {
  const options = state.period === "all"
    ? { weekday: "short", day: "numeric", month: "short", year: "numeric" }
    : { weekday: "short", day: "numeric", month: "long" };
  return h("th", { role: "rowheader", scope: "rowgroup", rowspan: rowCount, class: "col-date" },
    h("span", { class: "day-name" }, formatDate(date, options).replace(",", "")),
    dayExpenses.length > 1
      ? h("span", { class: "day-total" }, h("span", { class: "sr-only" }, "Day total "), formatMoney(sumAmounts(dayExpenses)))
      : null
  );
}

function expenseRow(expense, decimals, firstCell) {
  const isChanged = expense.id === state.changedId;
  return h("tr", { role: "row", class: isChanged ? "is-changed" : null, "data-row": expense.id },
    firstCell,
    h("td", { role: "cell", class: "col-title" }, h("span", { class: "entry-title" }, categoryIcon(expense.category), h("span", {}, String(expense.title)))),
    h("td", { role: "cell", class: "col-category" }, h("span", { class: "category-name" }, categoryName(expense.category))),
    h("td", { role: "cell", class: "col-payment" }, String(expense.paymentMethod)),
    h("td", { role: "cell", class: "col-amount" }, formatNumber(expense.amount, decimals)),
    h("td", { role: "cell", class: "col-actions" }, rowActions(expense))
  );
}

function groupByDate(expenses) {
  const days = new Map();
  for (const expense of expenses) {
    if (!days.has(expense.date)) days.set(expense.date, []);
    days.get(expense.date).push(expense);
  }
  return days;
}

function emptyContent() {
  const error = state.loadError || state.filterError;
  if (error) {
    return emptyMessage(null,
      error.isNetworkError ? "Can't reach the server" : "Couldn't load expenses",
      error.isNetworkError ? "Check that it is running, then try again" : error.message,
      button("Try again", refresh)
    );
  }
  if (!state.loaded) return emptyMessage(null, "Loading expenses");
  if (!state.expenses.length) {
    return emptyMessage("receipt", "Nothing recorded yet", "Add an expense and it is listed here under its day",
      button("Add expense", () => openExpenseDialog()));
  }
  if (hasFilters()) {
    return emptyMessage("magnifier",
      state.period === "all" ? "Nothing matches these filters" : `Nothing in ${periodName()} matches these filters`,
      null,
      button("Clear filters", clearFilters),
      ...(state.period === "all" ? [] : [button("Look in all time", () => setPeriod("all"))])
    );
  }
  return emptyMessage("receipt", `No entries in ${periodName()}`, null, button("Show all time", () => setPeriod("all")));
}

function renderLedger() {
  const expenses = state.loadError || state.filterError ? [] : visibleExpenses();
  el.ledger.querySelectorAll("tbody, tfoot").forEach((section) => section.remove());

  el.ledger.hidden = expenses.length === 0;
  el.ledgerEmpty.hidden = expenses.length > 0;
  if (!expenses.length) {
    el.ledgerEmpty.replaceChildren(...emptyContent());
    el.pagination.hidden = true;
    return;
  }

  const totalPages = Math.ceil(expenses.length / state.limit);
  state.page = Math.min(state.page, totalPages);
  const start = (state.page - 1) * state.limit;
  const onPage = expenses.slice(start, start + state.limit);
  const wholeDays = groupByDate(expenses);
  const decimals = expenses.every((expense) => Number.isInteger(expense.amount)) ? 0 : 2;

  for (const [date, rows] of groupByDate(onPage)) {
    el.ledger.append(
      h("tbody", { role: "rowgroup" }, rows.map((expense, index) =>
        expenseRow(expense, decimals, index === 0 ? dateCell(date, rows.length, wholeDays.get(date)) : null)
      ))
    );
  }

  const label = state.matches
    ? `${expenses.length} of ${countEntries(periodExpenses().length)} ${expenses.length === 1 ? "matches" : "match"}`
    : `Total for ${periodName()}`;
  el.ledger.append(
    h("tfoot", { role: "rowgroup" },
      h("tr", { role: "row" },
        h("th", { role: "rowheader", scope: "row", colspan: 4, class: "total-label" }, label),
        h("td", { role: "cell", class: "col-amount" },
          formatMoney(sumAmounts(expenses), decimals)),
        h("td", { role: "cell", class: "col-actions" })
      )
    )
  );

  el.pagination.hidden = expenses.length <= 10;
  el.pageInfo.textContent = `${start + 1} to ${start + onPage.length} of ${expenses.length}`;
  el.prevPageBtn.disabled = state.page <= 1;
  el.nextPageBtn.disabled = state.page >= totalPages;
}

function goToPage(page) {
  state.page = page;
  renderLedger();
  el.expensesTitle.scrollIntoView({ block: "start" });
}

// ------------------------------------------------------------ rendering

function render() {
  renderPeriod();
  renderAccount();
  renderBudget();
  renderTiles();
  renderCalendarCard();
  renderGaugeCard();
  renderChart();
  renderFilters();
  renderLedger();
  state.changedId = null;
}

async function refresh() {
  await loadExpenses();
  render();
}

/** Turns to the month and page that hold an expense. */
function revealExpense(expense) {
  const monthKey = monthKeyOf(expense.date);
  if (state.period === "month" && monthKey) state.monthKey = monthKey;
  const index = visibleExpenses().findIndex((item) => item.id === expense.id);
  if (index >= 0) state.page = Math.floor(index / state.limit) + 1;
  state.changedId = expense.id;
}

// ------------------------------------------------------------ add and edit

function paymentPick(name) {
  return h("label", { class: "chip" },
    h("input", { type: "radio", name: "payment", value: name, required: true }), icon(PAYMENT_ICONS[name]), name);
}

/** Marks the chips that say the same as the fields they fill in. */
function syncPicks() {
  const category = el.inpCategory.value.trim().toLowerCase();
  el.categoryPicks.querySelectorAll(".chip").forEach((item) => {
    item.setAttribute("aria-pressed", String(item.dataset.name.toLowerCase() === category));
  });
  document.querySelectorAll("[data-days-ago]").forEach((item) => {
    item.setAttribute("aria-pressed", String(daysAgo(item.dataset.daysAgo) === el.inpDate.value));
  });
}

function daysAgo(count) {
  const date = new Date();
  date.setDate(date.getDate() - Number(count));
  return toIsoDate(date);
}

/** Pass an expense to edit it, or null and what is already known about a new one. */
function openExpenseDialog(expense, known = {}) {
  el.expenseForm.reset();
  el.formError.hidden = true;
  el.expenseId.value = expense ? expense.id : "";
  el.dialogTitle.textContent = expense ? "Edit expense" : "Add expense";
  el.submitFormBtn.textContent = expense ? "Save changes" : "Add expense";

  const names = [...new Set([...(known.category ? [known.category] : []), ...favouriteCategories()])].slice(0, PICKS);
  el.categoryPicks.replaceChildren(...names.map((name) => {
    const item = chip(categoryName(name), false, () => {
      el.inpCategory.value = name;
      syncPicks();
    });
    item.dataset.name = name;
    return item;
  }));

  const { title = "", amount = "", date = state.day || toIsoDate(new Date()), category = "", paymentMethod } = expense || known;
  el.inpTitle.value = title;
  el.inpAmount.value = amount;
  el.inpDate.value = date;
  el.inpCategory.value = category;
  if (paymentMethod) el.expenseForm.elements.payment.value = paymentMethod;
  syncPicks();

  el.expenseDialog.showModal();
  el.inpAmount.focus();
}

/** "food" and "Food" would become two categories, so reuse the known spelling. */
function matchCategory(typed) {
  const known = [...knownCategories(), ...SUGGESTED_CATEGORIES];
  return known.find((name) => name.toLowerCase() === typed.toLowerCase()) || typed;
}

function showFormError(message) {
  el.formError.textContent = message;
  el.formError.hidden = false;
}

async function handleFormSubmit(event) {
  event.preventDefault();
  el.formError.hidden = true;

  const id = el.expenseId.value;
  const expense = {
    title: el.inpTitle.value.trim(),
    amount: roundMoney(el.inpAmount.value),
    category: matchCategory(el.inpCategory.value.trim()),
    paymentMethod: el.expenseForm.elements.payment.value,
    date: el.inpDate.value,
  };
  // The browser's own checks accept a title made of spaces.
  if (!expense.title || !expense.category) return showFormError("Title and category can't be blank");
  if (!(expense.amount > 0)) return showFormError("Amount must be more than zero");

  el.submitFormBtn.disabled = true;
  try {
    const saved = id ? (await ExpenseAPI.update(id, expense)).expense : await ExpenseAPI.create(expense);
    el.expenseDialog.close();
    if (!id) Object.assign(state.filters, { search: "", category: "", payment: "", date: "" });
    await loadExpenses();
    revealExpense(saved);
    render();
    if (!id) wallet.drop();
    if (id) el.ledger.querySelector(`[data-action="edit"][data-id="${CSS.escape(id)}"]`)?.focus();
    showToast(id ? `Saved ${saved.title}` : `Added ${saved.title}, ${formatMoney(saved.amount)}`);
  } catch (err) {
    showFormError(err.message);
  } finally {
    el.submitFormBtn.disabled = false;
  }
}

// ------------------------------------------------------------ budget

/** Rounds up to a figure that is easy to read, such as 50,000. */
function roundUp(value) {
  const step = niceStep(Math.max(value, 100) / 10);
  return Math.ceil(value / step) * step;
}

function openBudgetDialog() {
  const totals = new Map();
  for (const expense of state.expenses) {
    const key = monthKeyOf(expense.date);
    if (key) totals.set(key, (totals.get(key) || 0) + expense.amount);
  }
  const months = [...totals.values()];
  const average = months.length ? roundUp(months.reduce((sum, value) => sum + value, 0) / months.length) : 0;
  const highest = months.length ? roundUp(Math.max(...months)) : 0;
  const start = state.budget ?? (average || 20000);

  const max = roundUp(Math.max(start * 2, highest * 1.5, 20000));
  el.budgetSlider.max = max;
  el.budgetSlider.step = Math.max(niceStep(max / 200), 1);
  const picks = [["Average month", average], ["Highest month", highest]].filter(([, value]) => value);
  el.budgetPicks.replaceChildren(...picks.map(([label, value]) => {
    const item = chip(`${label}, ${formatMoney(value)}`, false, () => showBudget(value));
    item.dataset.value = value;
    return item;
  }));
  el.budgetError.hidden = true;
  el.removeBudgetBtn.hidden = state.budget === null;
  showBudget(start);
  el.budgetDialog.showModal();
  el.inpBudget.focus();
  el.inpBudget.select();
}

/** Shows an amount in the field, the slider and the text below them. */
function showBudget(value, from = null) {
  if (from !== el.inpBudget) el.inpBudget.value = value;
  el.budgetSlider.value = value;
  el.budgetSlider.style.setProperty("--share", `${Math.min((value / el.budgetSlider.max) * 100, 100)}%`);
  el.budgetPicks.querySelectorAll(".chip").forEach((item) => {
    item.setAttribute("aria-pressed", String(Number(item.dataset.value) === Number(value)));
  });
  if (!(value > 0)) {
    el.budgetPreview.textContent = "";
    return;
  }
  const status = budgetStatus(Number(value), sumAmounts(expensesInMonth(state.monthKey)), state.monthKey, toIsoDate(new Date()));
  const month = monthName(state.monthKey);
  el.budgetPreview.textContent = status.isOver
    ? `${month} is ${formatMoney(-status.left)} over this`
    : `${formatMoney(status.left)} left in ${month}${status.perDay ? `, or ${formatMoney(status.perDay)} a day` : ""}`;
}

async function saveBudget(amount) {
  el.budgetError.hidden = true;
  el.saveBudgetBtn.disabled = el.removeBudgetBtn.disabled = true;
  try {
    state.budget = (await BudgetAPI.set(amount)).amount;
    el.budgetDialog.close();
    renderBudget();
    showToast(amount === null ? "Budget removed" : `Budget set to ${formatMoney(state.budget)} a month`);
  } catch (err) {
    el.budgetError.textContent = err.message;
    el.budgetError.hidden = false;
  } finally {
    el.saveBudgetBtn.disabled = el.removeBudgetBtn.disabled = false;
  }
}

// ------------------------------------------------------------ delete

function openDeleteDialog(expense) {
  state.deleting = expense;
  el.deleteError.hidden = true;
  el.deleteTitle.textContent = `Delete ${expense.title}`;
  const date = formatDate(expense.date, { day: "numeric", month: "long", year: "numeric" });
  el.deleteText.textContent = `This removes ${formatMoney(expense.amount)} from ${date}. It can't be undone.`;
  el.deleteDialog.showModal();
}

async function handleDelete() {
  const expense = state.deleting;
  el.confirmDeleteBtn.disabled = true;
  try {
    await ExpenseAPI.remove(expense.id);
    el.deleteDialog.close();
    await foldRow(expense.id);
    await refresh();
    el.expensesTitle.focus({ preventScroll: true });
    showToast(`Deleted ${expense.title}`);
  } catch (err) {
    el.deleteError.textContent = err.message;
    el.deleteError.hidden = false;
  } finally {
    el.confirmDeleteBtn.disabled = false;
  }
}

/** Slides a deleted row away before the list is drawn again. */
async function foldRow(id) {
  const row = el.ledger.querySelector(`[data-row="${CSS.escape(id)}"]`);
  if (!row || !canAnimate()) return;
  await row.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(-32px)", opacity: 0 }],
    { duration: 220, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
}

async function handleLedgerClick(event) {
  const target = event.target.closest("button[data-action]");
  if (!target) return;
  const { action, id } = target.dataset;

  if (action === "delete") {
    openDeleteDialog(state.expenses.find((expense) => expense.id === id));
    return;
  }
  try {
    openExpenseDialog(await ExpenseAPI.getById(id));
  } catch (err) {
    showToast(`Couldn't open this expense. ${err.message}`, "error");
  }
}

// ------------------------------------------------------------ wiring

/** On touch screens, a swipe across the lime panel turns to another month. */
function swipeMonths() {
  let start = null;
  el.hero.addEventListener("touchstart", (event) => {
    const isOnWallet = event.target.closest("#wallet"); // dragging the wallet turns it
    start = event.touches.length === 1 && !isOnWallet ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  el.hero.addEventListener("touchend", (event) => {
    if (!start || state.period !== "month") return;
    const x = event.changedTouches[0].clientX - start.x;
    const y = event.changedTouches[0].clientY - start.y;
    if (Math.abs(x) < 56 || Math.abs(x) < Math.abs(y) * 1.5) return;
    const target = x > 0 ? el.prevMonthBtn : el.nextMonthBtn;
    if (!target.disabled) target.click();
  });
}

async function init() {
  const addBtn = h("button", {
    class: "btn btn-primary", id: "addBtn", type: "button", "aria-label": "Add expense", onclick: () => openExpenseDialog(),
  }, icon("plus"), h("span", { class: "btn-label" }, "Add expense"));
  await showTopbar(addBtn);
  el.paymentPicks.append(...Object.keys(PAYMENT_ICONS).map(paymentPick));

  el.prevMonthBtn.addEventListener("click", () => setPeriod("month", shiftMonth(state.monthKey, -1)));
  el.nextMonthBtn.addEventListener("click", () => setPeriod("month", shiftMonth(state.monthKey, 1)));
  el.periodMonthBtn.addEventListener("click", () => setPeriod("month"));
  el.periodAllBtn.addEventListener("click", () => setPeriod("all"));

  let searchTimer;
  const searchNow = () => {
    clearTimeout(searchTimer);
    const search = el.fSearch.value.trim();
    if (search !== state.filters.search) setFilters({ search });
  };
  el.fSearch.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchNow, SEARCH_DELAY_MS);
  });
  el.filters.addEventListener("submit", (event) => {
    event.preventDefault();
    searchNow();
  });
  el.fPayment.addEventListener("change", () => setFilters({ payment: el.fPayment.value }));
  el.fDate.addEventListener("change", () => {
    if (!el.fDate.value) state.day = null;
    setFilters({ date: el.fDate.value });
  });
  el.clearFiltersBtn.addEventListener("click", () => {
    clearFilters();
    el.fSearch.focus();
  });

  el.pageLimit.addEventListener("change", () => {
    state.limit = Number(el.pageLimit.value);
    state.page = 1;
    renderLedger();
  });
  el.prevPageBtn.addEventListener("click", () => goToPage(state.page - 1));
  el.nextPageBtn.addEventListener("click", () => goToPage(state.page + 1));

  el.expenseForm.addEventListener("submit", handleFormSubmit);
  el.inpCategory.addEventListener("input", syncPicks);
  el.inpDate.addEventListener("input", syncPicks);
  document.querySelectorAll("[data-days-ago]").forEach((item) => {
    item.addEventListener("click", () => {
      el.inpDate.value = daysAgo(item.dataset.daysAgo);
      syncPicks();
    });
  });

  el.budgetBtn.addEventListener("click", openBudgetDialog);
  el.budgetSlider.addEventListener("input", () => showBudget(Number(el.budgetSlider.value)));
  el.inpBudget.addEventListener("input", () => showBudget(Number(el.inpBudget.value), el.inpBudget));
  el.removeBudgetBtn.addEventListener("click", () => saveBudget(null));
  el.budgetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveBudget(roundMoney(el.inpBudget.value));
  });
  swipeMonths();

  el.ledger.addEventListener("click", handleLedgerClick);
  el.confirmDeleteBtn.addEventListener("click", handleDelete);

  wireDialogs();
  renderLedger();
  refresh();
}

document.addEventListener("DOMContentLoaded", init);
