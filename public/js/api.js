/**
 * api.js
 * Thin wrapper around fetch() for the routes in routes/expenses.js and
 * routes/admin.js. The sign-in routes are in forms.js.
 *
 * Every call is announced as an "api-log" CustomEvent on window, which
 * app.js lists in the request log.
 */

const API_BASE = "/api";

/**
 * Core request helper. Every ExpenseAPI method funnels through here so
 * logging, error handling, and JSON parsing stay in one place.
 */
async function apiRequest(method, path, body) {
  const url = `${API_BASE}${path}`;
  const startedAt = performance.now();

  let response = null;
  let text = "";
  let networkError = null;

  try {
    response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    text = await response.text();
  } catch (err) {
    networkError = err;
  }

  window.dispatchEvent(
    new CustomEvent("api-log", {
      detail: {
        method,
        path,
        status: networkError ? null : response.status,
        ok: networkError ? false : response.ok,
        durationMs: Math.round(performance.now() - startedAt),
        at: new Date(),
      },
    })
  );

  if (networkError) {
    const err = new Error("Can't reach the server");
    err.isNetworkError = true;
    throw err;
  }

  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`The server sent a reply that isn't JSON (status ${response.status})`);
  }

  if (response.status === 401) {
    // The session ended. Come back to this page after signing in again.
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    return new Promise(() => {}); // the page is leaving, so don't show an error
  }

  if (!response.ok) {
    const err = new Error((data && data.message) || `Request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return data;
}

const AccountAPI = {
  /** GET /api/me */
  me() {
    return apiRequest("GET", "/me");
  },
};

/** Only admins get an answer from these. */
const AdminAPI = {
  /** GET /api/admin/users */
  getUsers() {
    return apiRequest("GET", "/admin/users");
  },

  /** PATCH /api/admin/users/:id  { role } or { blocked } */
  updateUser(id, changes) {
    return apiRequest("PATCH", `/admin/users/${encodeURIComponent(id)}`, changes);
  },

  /** GET /api/admin/activity */
  getActivity() {
    return apiRequest("GET", "/admin/activity");
  },
};

const ExpenseAPI = {
  /** GET /api/expenses, or one page of them when page and limit are both given */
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

  /** GET /api/expenses/trends */
  getTrends() {
    return apiRequest("GET", `/expenses/trends`);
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
