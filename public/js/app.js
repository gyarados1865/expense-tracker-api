/**
 * app.js
 * -----------------------------------------------------------------------
 * UI logic for the ExpenseTracker dashboard. Talks to the backend only
 * through ExpenseAPI (api.js) — no direct fetch() calls live here.
 * -----------------------------------------------------------------------
 */

const CURRENCY = "Rs";

const el = {
  terminalBody: document.getElementById("terminalBody"),
  footerOrigin: document.getElementById("footerOrigin"),

  statTotal: document.getElementById("statTotal"),
  statCount: document.getElementById("statCount"),
  statAvg: document.getElementById("statAvg"),
  statHigh: document.getElementById("statHigh"),

  fSearch: document.getElementById("fSearch"),
  fCategory: document.getElementById("fCategory"),
  fPayment: document.getElementById("fPayment"),
  fDate: document.getElementById("fDate"),
  applyFiltersBtn: document.getElementById("applyFiltersBtn"),
  clearFiltersBtn: document.getElementById("clearFiltersBtn"),
  filterNote: document.getElementById("filterNote"),

  tableBody: document.getElementById("expenseTableBody"),

  pagination: document.getElementById("pagination"),
  pageLimit: document.getElementById("pageLimit"),
  prevPageBtn: document.getElementById("prevPageBtn"),
  nextPageBtn: document.getElementById("nextPageBtn"),
  pageInfo: document.getElementById("pageInfo"),

  openAddModalBtn: document.getElementById("openAddModalBtn"),
  heroAddBtn: document.getElementById("heroAddBtn"),
  modalOverlay: document.getElementById("modalOverlay"),
  modalTitle: document.getElementById("modalTitle"),
  modalCloseBtn: document.getElementById("modalCloseBtn"),
  cancelFormBtn: document.getElementById("cancelFormBtn"),
  expenseForm: document.getElementById("expenseForm"),
  expenseId: document.getElementById("expenseId"),
  inpTitle: document.getElementById("inpTitle"),
  inpAmount: document.getElementById("inpAmount"),
  inpDate: document.getElementById("inpDate"),
  inpCategory: document.getElementById("inpCategory"),
  inpPayment: document.getElementById("inpPayment"),
  formError: document.getElementById("formError"),

  toastStack: document.getElementById("toastStack"),
};

const state = {
  page: 1,
  limit: 10,
  totalPages: 1,
};

// -------------------------------------------------------------------------
// Terminal log (mirrors every real API call — the whole point of this UI)
// -------------------------------------------------------------------------
const MAX_TERMINAL_LINES = 40;

window.addEventListener("api-log", (evt) => {
  const { method, path, status, ok, durationMs, error } = evt.detail;

  const line = document.createElement("div");
  line.className = "term-line";

  const statusSpan = error
    ? `<span class="term-err">NETWORK ERROR</span>`
    : `<span class="${ok ? "term-ok" : status >= 500 ? "term-err" : "term-warn"}">${status}</span>`;

  line.innerHTML =
    `<span class="term-prompt">$</span> <span class="term-method">${method}</span> ` +
    `/api${path} → ${statusSpan} <span class="term-time">(${durationMs}ms)</span>`;

  el.terminalBody.appendChild(line);

  while (el.terminalBody.children.length > MAX_TERMINAL_LINES) {
    el.terminalBody.removeChild(el.terminalBody.firstChild);
  }
  el.terminalBody.scrollTop = el.terminalBody.scrollHeight;
});

// -------------------------------------------------------------------------
// Toasts
// -------------------------------------------------------------------------
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  el.toastStack.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity .25s ease";
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

// -------------------------------------------------------------------------
// Formatting helpers
// -------------------------------------------------------------------------
function formatMoney(amount) {
  const n = Number(amount) || 0;
  return `${CURRENCY} ${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function paymentBadgeClass(method) {
  return `badge-payment-${String(method).replace(/\s+/g, "-")}`;
}

// -------------------------------------------------------------------------
// Summary cards
// -------------------------------------------------------------------------
async function loadSummary() {
  try {
    const summary = await ExpenseAPI.getSummary();
    el.statTotal.textContent = formatMoney(summary.totalExpenses);
    el.statCount.textContent = summary.numberOfTransactions ?? 0;
    el.statAvg.textContent = formatMoney(summary.averageExpense);
    el.statHigh.textContent = summary.highestExpense
      ? `${formatMoney(summary.highestExpense.amount)}`
      : "—";
  } catch (err) {
    console.error(err);
  }
}

// -------------------------------------------------------------------------
// Filters
// -------------------------------------------------------------------------
function getActiveFilter() {
  const search = el.fSearch.value.trim();
  const category = el.fCategory.value.trim();
  const payment = el.fPayment.value;
  const date = el.fDate.value;

  if (search) return { type: "search", value: search, label: `title contains "${search}"` };
  if (category) return { type: "category", value: category, label: `category = "${category}"` };
  if (payment) return { type: "payment", value: payment, label: `payment method = "${payment}"` };
  if (date) return { type: "date", value: date, label: `date = ${date}` };
  return null;
}

function clearFilters() {
  el.fSearch.value = "";
  el.fCategory.value = "";
  el.fPayment.value = "";
  el.fDate.value = "";
  state.page = 1;
  loadExpenses();
}

// -------------------------------------------------------------------------
// Table rendering
// -------------------------------------------------------------------------
function renderRows(expenses) {
  if (!expenses || expenses.length === 0) {
    el.tableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">No expenses found. Try a different filter, or add a new expense.</td></tr>`;
    return;
  }

  el.tableBody.innerHTML = expenses
    .map(
      (exp) => `
      <tr data-id="${exp.id}">
        <td class="cell-title">${escapeHtml(exp.title)}</td>
        <td class="cell-amount">${formatMoney(exp.amount)}</td>
        <td><span class="badge">${escapeHtml(exp.category)}</span></td>
        <td><span class="badge ${paymentBadgeClass(exp.paymentMethod)}">${escapeHtml(exp.paymentMethod)}</span></td>
        <td class="cell-date">${escapeHtml(exp.date)}</td>
        <td class="td-actions">
          <span class="row-actions">
            <button class="btn-icon-sm" data-action="edit" data-id="${exp.id}" title="Edit">✎</button>
            <button class="btn-icon-sm danger" data-action="delete" data-id="${exp.id}" title="Delete">🗑</button>
          </span>
        </td>
      </tr>`
    )
    .join("");
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// -------------------------------------------------------------------------
// Load + render the expense list (filtered or paginated)
// -------------------------------------------------------------------------
async function loadExpenses() {
  el.tableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">Loading expenses…</td></tr>`;

  const filter = getActiveFilter();

  try {
    if (filter) {
      el.filterNote.hidden = false;
      el.filterNote.textContent = `Showing results where ${filter.label} — pagination is disabled while a filter is active.`;
      el.pagination.style.display = "none";

      let results;
      if (filter.type === "search") results = await ExpenseAPI.searchByTitle(filter.value);
      else if (filter.type === "category") results = await ExpenseAPI.getByCategory(filter.value);
      else if (filter.type === "payment") results = await ExpenseAPI.getByPaymentMethod(filter.value);
      else results = await ExpenseAPI.getByDate(filter.value);

      renderRows(results);
    } else {
      el.filterNote.hidden = true;
      el.pagination.style.display = "flex";

      const result = await ExpenseAPI.getAll({ page: state.page, limit: state.limit });
      renderRows(result.data);
      state.totalPages = result.totalPages || 1;
      el.pageInfo.textContent = `Page ${result.page} of ${state.totalPages} · ${result.totalExpenses} total`;
      el.prevPageBtn.disabled = result.page <= 1;
      el.nextPageBtn.disabled = result.page >= state.totalPages;
    }
  } catch (err) {
    el.tableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">Couldn't load expenses: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// -------------------------------------------------------------------------
// Modal (add / edit)
// -------------------------------------------------------------------------
function openModal(mode, expense) {
  el.formError.hidden = true;
  el.expenseForm.reset();

  if (mode === "edit" && expense) {
    el.modalTitle.textContent = "Edit Expense";
    el.expenseId.value = expense.id;
    el.inpTitle.value = expense.title;
    el.inpAmount.value = expense.amount;
    el.inpDate.value = expense.date;
    el.inpCategory.value = expense.category;
    el.inpPayment.value = expense.paymentMethod;
  } else {
    el.modalTitle.textContent = "Add Expense";
    el.expenseId.value = "";
    el.inpDate.value = new Date().toISOString().slice(0, 10);
  }

  el.modalOverlay.hidden = false;
  el.inpTitle.focus();
}

function closeModal() {
  el.modalOverlay.hidden = true;
}

async function handleFormSubmit(evt) {
  evt.preventDefault();
  el.formError.hidden = true;

  const id = el.expenseId.value;
  const payload = {
    title: el.inpTitle.value.trim(),
    amount: Number(el.inpAmount.value),
    category: el.inpCategory.value.trim(),
    paymentMethod: el.inpPayment.value,
    date: el.inpDate.value,
  };

  if (!payload.title || !payload.category || !payload.paymentMethod || !payload.date) {
    return showFormError("All fields are required.");
  }
  if (!(payload.amount > 0)) {
    return showFormError("Amount must be a positive number.");
  }

  const submitBtn = document.getElementById("submitFormBtn");
  submitBtn.disabled = true;

  try {
    if (id) {
      await ExpenseAPI.update(id, payload);
      showToast("Expense updated successfully.", "success");
    } else {
      await ExpenseAPI.create(payload);
      showToast("Expense added successfully.", "success");
    }
    closeModal();
    await Promise.all([loadExpenses(), loadSummary()]);
  } catch (err) {
    showFormError(err.message);
  } finally {
    submitBtn.disabled = false;
  }
}

function showFormError(message) {
  el.formError.textContent = message;
  el.formError.hidden = false;
}

// -------------------------------------------------------------------------
// Row actions (edit / delete) — event delegation on the table body
// -------------------------------------------------------------------------
async function handleTableClick(evt) {
  const btn = evt.target.closest("button[data-action]");
  if (!btn) return;

  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === "edit") {
    try {
      const expense = await ExpenseAPI.getById(id);
      openModal("edit", expense);
    } catch (err) {
      showToast(`Couldn't load expense: ${err.message}`, "error");
    }
  }

  if (action === "delete") {
    const row = btn.closest("tr");
    const title = row?.querySelector(".cell-title")?.textContent || "this expense";
    if (!confirm(`Delete "${title}"? This can't be undone.`)) return;

    try {
      await ExpenseAPI.remove(id);
      showToast("Expense deleted.", "success");
      await Promise.all([loadExpenses(), loadSummary()]);
    } catch (err) {
      showToast(`Couldn't delete: ${err.message}`, "error");
    }
  }
}

// -------------------------------------------------------------------------
// Wiring
// -------------------------------------------------------------------------
function init() {
  el.footerOrigin.textContent = window.location.origin;

  el.applyFiltersBtn.addEventListener("click", () => {
    state.page = 1;
    loadExpenses();
  });
  el.clearFiltersBtn.addEventListener("click", clearFilters);
  [el.fSearch, el.fCategory, el.fDate].forEach((input) =>
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        state.page = 1;
        loadExpenses();
      }
    })
  );
  el.fPayment.addEventListener("change", () => {
    state.page = 1;
    loadExpenses();
  });

  el.pageLimit.addEventListener("change", () => {
    state.limit = Number(el.pageLimit.value);
    state.page = 1;
    loadExpenses();
  });
  el.prevPageBtn.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      loadExpenses();
    }
  });
  el.nextPageBtn.addEventListener("click", () => {
    if (state.page < state.totalPages) {
      state.page += 1;
      loadExpenses();
    }
  });

  el.openAddModalBtn.addEventListener("click", () => openModal("add"));
  el.heroAddBtn.addEventListener("click", () => openModal("add"));
  el.modalCloseBtn.addEventListener("click", closeModal);
  el.cancelFormBtn.addEventListener("click", closeModal);
  el.modalOverlay.addEventListener("click", (e) => {
    if (e.target === el.modalOverlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.modalOverlay.hidden) closeModal();
  });

  el.expenseForm.addEventListener("submit", handleFormSubmit);
  el.tableBody.addEventListener("click", handleTableClick);

  loadSummary();
  loadExpenses();
}

document.addEventListener("DOMContentLoaded", init);
