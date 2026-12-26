/**
 * app.js
 * UI logic for the expense book. Talks to the backend only through
 * ExpenseAPI (api.js); no direct fetch() calls live here.
 */

const MAX_LOG_ROWS = 40;
const SEARCH_DELAY_MS = 250;
const SUGGESTED_CATEGORIES = [
  "Food", "Transport", "Utilities", "Entertainment", "Health", "Shopping", "Rent", "Other",
];

const byId = (id) => document.getElementById(id);

const el = {
  periodTitle: byId("periodTitle"),
  monthStepper: byId("monthStepper"),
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
  khataCover: byId("khataCover"),
  khataLabel: byId("khataLabel"),

  chartTitle: byId("chartTitle"),
  chart: byId("chart"),
  categories: byId("categories"),

  expensesTitle: byId("expensesTitle"),
  filters: byId("filters"),
  fSearch: byId("fSearch"),
  fCategory: byId("fCategory"),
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

  logBody: byId("logBody"),
  footerOrigin: byId("footerOrigin"),

  addBtn: byId("addBtn"),
  expenseDialog: byId("expenseDialog"),
  dialogTitle: byId("dialogTitle"),
  expenseForm: byId("expenseForm"),
  expenseId: byId("expenseId"),
  inpTitle: byId("inpTitle"),
  inpAmount: byId("inpAmount"),
  inpDate: byId("inpDate"),
  inpCategory: byId("inpCategory"),
  inpPayment: byId("inpPayment"),
  categoryList: byId("categoryList"),
  formError: byId("formError"),
  submitFormBtn: byId("submitFormBtn"),

  deleteDialog: byId("deleteDialog"),
  deleteTitle: byId("deleteTitle"),
  deleteText: byId("deleteText"),
  deleteError: byId("deleteError"),
  confirmDeleteBtn: byId("confirmDeleteBtn"),

  toasts: byId("toasts"),
};

const state = {
  expenses: [], // newest first
  summary: null, // all-time figures from GET /expenses/summary
  loaded: false,
  loadError: null,

  period: "month", // "month" or "all"
  monthKey: currentMonthKey(),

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

function knownCategories() {
  const used = state.expenses.map((expense) => String(expense.category));
  return [...new Set(used)].sort((a, b) => a.localeCompare(b));
}

// ------------------------------------------------------------ loading

function newestFirst(expenses) {
  // Later entries sit at the end of the file, so reversing first puts the most
  // recently added on top within a day. The sort is stable and keeps that.
  return [...expenses].reverse().sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

async function loadExpenses() {
  try {
    const [expenses, summary] = await Promise.all([ExpenseAPI.getAll(), ExpenseAPI.getSummary()]);
    const isFirstLoad = !state.loaded;
    state.expenses = newestFirst(expenses);
    state.summary = summary;
    state.loaded = true;
    state.loadError = null;

    if (isFirstLoad) {
      const latest = state.expenses.map((expense) => monthKeyOf(expense.date)).find(Boolean);
      if (latest) state.monthKey = latest;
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

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const canAnimate = () => !reducedMotion.matches && !document.hidden;

/** Counts a figure from the value it shows now to the new one. */
function tweenMoney(node, target) {
  const from = Number(node.dataset.value || 0);
  node.dataset.value = target;
  cancelAnimationFrame(Number(node.dataset.frame || 0));
  clearTimeout(Number(node.dataset.timer || 0));

  if (from === target || !canAnimate()) {
    node.textContent = formatMoney(target);
    return;
  }

  const duration = 500;
  const startedAt = performance.now();
  const step = (now) => {
    const progress = Math.min((now - startedAt) / duration, 1);
    const eased = 1 - (1 - progress) ** 4;
    node.textContent = progress < 1
      ? formatMoney(Math.round(from + (target - from) * eased))
      : formatMoney(target);
    if (progress < 1) node.dataset.frame = requestAnimationFrame(step);
  };
  node.dataset.frame = requestAnimationFrame(step);
  // Frames stop when the tab is hidden, so make sure the real figure lands.
  node.dataset.timer = setTimeout(() => {
    cancelAnimationFrame(Number(node.dataset.frame));
    node.textContent = formatMoney(target);
  }, duration + 100);
}

/** Opens the book, changes the label behind the cover, and closes it again. */
function setKhataLabel(text) {
  if (el.khataLabel.textContent === text) return;
  const isFirst = el.khataLabel.textContent === "";
  if (isFirst || !canAnimate() || !el.khataCover.animate) {
    el.khataLabel.textContent = text;
    return;
  }
  el.khataCover.animate(
    [
      { transform: "scaleX(1) skewY(0deg)", easing: "cubic-bezier(0.55, 0, 0.8, 0.4)" },
      { transform: "scaleX(0.06) skewY(-10deg)", easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      { transform: "scaleX(1) skewY(0deg)" },
    ],
    { duration: 720 }
  );
  clearTimeout(setKhataLabel.timer);
  setKhataLabel.timer = setTimeout(() => {
    el.khataLabel.textContent = text;
  }, 340);
}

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
  el.monthStepper.hidden = !isMonth;
  el.prevMonthBtn.disabled = state.monthKey <= first;
  el.nextMonthBtn.disabled = state.monthKey >= last;
  setKhataLabel(isMonth ? monthTitle(state.monthKey) : "All time");
}

function renderAccount() {
  const expenses = periodExpenses();
  const total = sumAmounts(expenses);
  const isMonth = state.period === "month";

  el.totalLabel.textContent = isMonth ? `Spent in ${monthName(state.monthKey)}` : "Spent in total";
  tweenMoney(el.statTotal, total);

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

function dailyBars() {
  const totals = new Map();
  for (const expense of expensesInMonth(state.monthKey)) {
    const day = totals.get(expense.date) || { value: 0, count: 0 };
    totals.set(expense.date, { value: day.value + expense.amount, count: day.count + 1 });
  }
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

function renderCharts() {
  const isMonth = state.period === "month";
  el.chartTitle.textContent = isMonth ? "Spending by day" : "Spending by month";
  renderBarChart(el.chart, {
    bars: isMonth ? dailyBars() : monthlyBars(),
    selected: isMonth ? state.filters.date : "",
    emptyText: `No entries in ${periodName()}`,
    onSelect: (key) => {
      if (isMonth) setFilters({ date: state.filters.date === key ? "" : key });
      else setPeriod("month", key);
    },
  });

  const totals = new Map();
  for (const expense of periodExpenses()) {
    const name = String(expense.category);
    totals.set(name, (totals.get(name) || 0) + expense.amount);
  }
  renderCategories(el.categories, {
    totals: [...totals].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    selected: state.filters.category,
    onSelect: (name) => setFilters({ category: state.filters.category === name ? "" : name }),
  });
}

// ------------------------------------------------------------ filters

function renderFilters() {
  const { search, category, payment, date } = state.filters;
  const options = knownCategories().map((name) => h("option", { value: name }, name));
  el.fCategory.replaceChildren(h("option", { value: "" }, "All categories"), ...options);
  el.fCategory.value = category;
  el.fPayment.value = payment;
  el.fDate.value = date;
  if (el.fSearch.value.trim() !== search) el.fSearch.value = search;
  el.clearFiltersBtn.hidden = !hasFilters();

  const suggestions = new Set([...SUGGESTED_CATEGORIES, ...knownCategories()]);
  el.categoryList.replaceChildren(...[...suggestions].map((name) => h("option", { value: name })));
}

async function setFilters(changes) {
  Object.assign(state.filters, changes);
  state.page = 1;
  // A date in another month would match nothing, so go to its month.
  const dateMonth = monthKeyOf(changes.date || "");
  if (dateMonth) state.monthKey = dateMonth;
  renderFilters();
  if (await loadMatches()) render();
}

function clearFilters() {
  el.fSearch.value = "";
  return setFilters({ search: "", category: "", payment: "", date: "" });
}

function setPeriod(period, monthKey = state.monthKey) {
  state.period = period;
  state.monthKey = monthKey;
  state.page = 1;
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
      type: "button", class: "btn btn-icon btn-bare",
      "data-action": "edit", "data-id": expense.id, "aria-label": `Edit ${expense.title}`,
    }, icon("edit")),
    h("button", {
      type: "button", class: "btn btn-icon btn-bare",
      "data-action": "delete", "data-id": expense.id, "aria-label": `Delete ${expense.title}`,
    }, icon("delete"))
  );
}

function dateCell(date, rowCount, dayExpenses) {
  const options = state.period === "all"
    ? { weekday: "short", day: "numeric", month: "short", year: "numeric" }
    : { weekday: "short", day: "numeric", month: "long" };
  return h("th", { role: "rowheader", scope: "rowgroup", rowspan: rowCount, class: "col-date" },
    h("span", { class: "day" }, formatDate(date, options).replace(",", "")),
    dayExpenses.length > 1
      ? h("span", { class: "day-total" }, h("span", { class: "sr-only" }, "Day total "), formatMoney(sumAmounts(dayExpenses)))
      : null
  );
}

function expenseRow(expense, decimals, firstCell) {
  const isChanged = expense.id === state.changedId;
  return h("tr", { role: "row", class: isChanged ? "is-changed" : null },
    firstCell,
    h("td", { role: "cell", class: "col-title" }, String(expense.title)),
    h("td", { role: "cell", class: "col-category" }, String(expense.category)),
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

function emptyMessage(title, text, ...buttons) {
  return [
    h("p", { class: "empty-title" }, title),
    text ? h("p", { class: "note" }, text) : null,
    buttons.length ? h("div", { class: "empty-actions" }, buttons) : null,
  ].filter(Boolean);
}

function button(label, onclick) {
  return h("button", { type: "button", class: "btn", onclick }, label);
}

function emptyContent() {
  const error = state.loadError || state.filterError;
  if (error) {
    return emptyMessage(
      error.isNetworkError ? "Can't reach the server" : "Couldn't load expenses",
      error.isNetworkError ? "Check that it is running, then try again" : error.message,
      button("Try again", refresh)
    );
  }
  if (!state.loaded) return emptyMessage("Loading expenses");
  if (!state.expenses.length) {
    return emptyMessage("Nothing recorded yet", "Add an expense and it is listed here under its day",
      button("Add expense", () => openExpenseDialog()));
  }
  if (hasFilters()) {
    return emptyMessage(
      state.period === "all" ? "Nothing matches these filters" : `Nothing in ${periodName()} matches these filters`,
      null,
      button("Clear filters", clearFilters),
      ...(state.period === "all" ? [] : [button("Look in all time", () => setPeriod("all"))])
    );
  }
  return emptyMessage(`No entries in ${periodName()}`, null, button("Show all time", () => setPeriod("all")));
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
          h("span", { class: "double-rule" }, formatMoney(sumAmounts(expenses), decimals))),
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
  renderCharts();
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

function openExpenseDialog(expense) {
  el.expenseForm.reset();
  el.formError.hidden = true;
  el.expenseId.value = expense ? expense.id : "";
  el.dialogTitle.textContent = expense ? "Edit expense" : "Add expense";
  el.submitFormBtn.textContent = expense ? "Save changes" : "Add expense";

  if (expense) {
    el.inpTitle.value = expense.title;
    el.inpAmount.value = expense.amount;
    el.inpDate.value = expense.date;
    el.inpCategory.value = expense.category;
    el.inpPayment.value = expense.paymentMethod;
  } else {
    el.inpDate.value = toIsoDate(new Date());
  }

  el.expenseDialog.showModal();
  el.inpTitle.focus();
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
    paymentMethod: el.inpPayment.value,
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
    if (id) el.ledger.querySelector(`[data-action="edit"][data-id="${CSS.escape(id)}"]`)?.focus();
    showToast(id ? `Saved ${saved.title}` : `Added ${saved.title}, ${formatMoney(saved.amount)}`);
  } catch (err) {
    showFormError(err.message);
  } finally {
    el.submitFormBtn.disabled = false;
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

// ------------------------------------------------------------ messages

function showToast(message, type = "done") {
  const toast = h("div", { class: `toast toast-${type}` }, type === "error" ? icon("alert") : null, message);
  el.toasts.append(toast);
  setTimeout(() => {
    toast.classList.add("is-leaving");
    setTimeout(() => toast.remove(), 200);
  }, type === "error" ? 6000 : 3200);
}

window.addEventListener("api-log", (event) => {
  const { method, path, status, ok, durationMs, at } = event.detail;
  el.logBody.prepend(
    h("tr", {},
      h("td", { class: "log-time" }, at.toLocaleTimeString(DATE_LOCALE)),
      h("td", { class: "log-method" }, method),
      h("td", { class: "log-path" }, `/api${path}`),
      h("td", { class: ok ? "log-status" : "log-status is-error" }, status ?? "No reply"),
      h("td", { class: "log-duration" }, `${durationMs} ms`)
    )
  );
  while (el.logBody.rows.length > MAX_LOG_ROWS) el.logBody.lastElementChild.remove();
});

// ------------------------------------------------------------ wiring

function init() {
  el.footerOrigin.textContent = window.location.origin;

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
  el.fCategory.addEventListener("change", () => setFilters({ category: el.fCategory.value }));
  el.fPayment.addEventListener("change", () => setFilters({ payment: el.fPayment.value }));
  el.fDate.addEventListener("change", () => setFilters({ date: el.fDate.value }));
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

  el.addBtn.addEventListener("click", () => openExpenseDialog());
  el.expenseForm.addEventListener("submit", handleFormSubmit);
  el.ledger.addEventListener("click", handleLedgerClick);
  el.confirmDeleteBtn.addEventListener("click", handleDelete);

  document.querySelectorAll("dialog").forEach((dialog) => {
    // The backdrop reports the dialog itself as the target. Check where the press
    // began too, or selecting text and letting go outside would close the form.
    let pressedBackdrop = false;
    dialog.addEventListener("pointerdown", (event) => {
      pressedBackdrop = event.target === dialog;
    });
    dialog.addEventListener("click", (event) => {
      const onBackdrop = pressedBackdrop && event.target === dialog;
      if (onBackdrop || event.target.closest("[data-close]")) dialog.close();
    });
  });

  renderLedger();
  refresh();
}

document.addEventListener("DOMContentLoaded", init);
