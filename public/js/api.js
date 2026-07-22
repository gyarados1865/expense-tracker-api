/**
 * api.js
 * -----------------------------------------------------------------------
 * Thin wrapper around fetch() for every route exposed by the Express
 * backend (routes/expenses.js -> controllers/expenseController.js).
 *
 * Every call is logged (method, path, status, duration) as a
 * "api-log" CustomEvent on window, which app.js renders into the
 * terminal-style panel in the hero section. This is what replaces
 * needing Postman/Thunder Client to see what the API is doing.
 * -----------------------------------------------------------------------
 */

const API_BASE = "/api";

/**
 * Core request helper. Every ExpenseAPI method funnels through here so
 * logging, error handling, and JSON parsing stay in one place.
 */
async function apiRequest(method, path, body) {
  const url = `${API_BASE}${path}`;
  const startedAt = performance.now();

  let response;
  let data = null;
  let networkError = null;

  try {
    response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch (err) {
    networkError = err;
  }

  const durationMs = Math.round(performance.now() - startedAt);

  window.dispatchEvent(
    new CustomEvent("api-log", {
      detail: {
        method,
        path,
        status: networkError ? null : response.status,
        ok: networkError ? false : response.ok,
        durationMs,
        error: networkError ? networkError.message : null,
      },
    })
  );

  if (networkError) {
    throw new Error(
      `Network error calling ${method} ${path}: ${networkError.message}. Is the server running?`
    );
  }

  if (!response.ok) {
    const message = (data && data.message) || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.payload = data;
    throw err;
  }

  return data;
}

const ExpenseAPI = {
  /** GET /api/expenses            (supports ?page=&limit=) */
  /** GET /api/expenses?page=&limit=  -> paginated envelope when both are provided */
  getAll({ page, limit } = {}) {
    const params = new URLSearchParams();
    if (page) params.set("page", page);
    if (limit) params.set("limit", limit);
    const qs = params.toString();
    return apiRequest("GET", `/expenses${qs ? `?${qs}` : ""}`);
  },

  /** GET /api/expenses/:id */
  getById(id) {
    return apiRequest("GET", `/expenses/${encodeURIComponent(id)}`);
  },

  /** GET /api/expenses/category/:category */
  getByCategory(category) {
    return apiRequest("GET", `/expenses/category/${encodeURIComponent(category)}`);
  },

  /** GET /api/expenses/payment/:method */
  getByPaymentMethod(method) {
    return apiRequest("GET", `/expenses/payment/${encodeURIComponent(method)}`);
  },

  /** GET /api/expenses/date/:date  (YYYY-MM-DD) */
  getByDate(date) {
    return apiRequest("GET", `/expenses/date/${encodeURIComponent(date)}`);
  },

  /** GET /api/expenses/search/:title */
  searchByTitle(title) {
    return apiRequest("GET", `/expenses/search/${encodeURIComponent(title)}`);
  },

  /** GET /api/expenses/summary */
  getSummary() {
    return apiRequest("GET", `/expenses/summary`);
  },

  /** POST /api/expenses */
  create(expense) {
    return apiRequest("POST", `/expenses`, expense);
  },

  /** PUT /api/expenses/:id */
  update(id, expense) {
    return apiRequest("PUT", `/expenses/${encodeURIComponent(id)}`, expense);
  },

  /** DELETE /api/expenses/:id */
  remove(id) {
    return apiRequest("DELETE", `/expenses/${encodeURIComponent(id)}`);
  },
};
