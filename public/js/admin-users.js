/**
 * admin-users.js
 * Every account with its totals. Admins can change a role or block someone.
 */

const state = { me: null, users: [], loadError: null, loaded: false, search: "", show: "all", managing: null, changedId: null };

const FILTERS = {
  all: () => true,
  admins: (user) => user.role === "admin",
  blocked: (user) => user.blocked,
  unconfirmed: (user) => !user.confirmed,
};

function statusOf(user) {
  if (user.blocked) return "Blocked";
  if (!user.confirmed) return "Not confirmed";
  if (user.isOwner) return "Owner";
  return user.role === "admin" ? "Admin" : "User";
}

function visibleUsers() {
  const search = state.search.toLowerCase();
  return state.users.filter((user) =>
    FILTERS[state.show](user) && `${user.name} ${user.email}`.toLowerCase().includes(search));
}

function userRow(user) {
  const isMe = user.id === state.me.id;
  return h("tr", { class: user.id === state.changedId ? "is-changed" : null },
    h("th", { scope: "row", class: "col-title" },
      h("span", {}, h("span", { class: "person-name" }, user.name || user.email, isMe ? h("span", { class: "quiet" }, " (you)") : null),
        user.name ? h("span", { class: "person-email" }, user.email) : null)),
    h("td", { class: user.blocked ? "col-category is-blocked" : "col-category" }, statusOf(user)),
    h("td", { class: "col-payment" }, formatInstant(user.joinedAt)),
    h("td", { class: "col-active" }, user.lastActiveAt ? formatInstant(user.lastActiveAt) : "Never"),
    h("td", { class: "col-amount" }, h("span", {}, formatNumber(user.total), h("span", { class: "person-entries" }, countEntries(user.entries)))),
    h("td", { class: "col-actions" }, h("div", { class: "row-actions" },
      h("button", {
        type: "button", class: "btn btn-icon", "data-id": user.id, "aria-label": `Manage ${user.name || user.email}`,
        onclick: () => openManage(user),
      }, icon("edit"))))
  );
}

function render() {
  const users = state.loadError ? [] : visibleUsers();
  byId("people").hidden = !users.length;
  byId("peopleEmpty").hidden = users.length > 0;
  byId("peopleBody").replaceChildren(...users.map(userRow));
  byId("peopleCount").textContent = state.loaded && !state.loadError
    ? users.length === state.users.length ? countOf(users.length, "account", "accounts") : `${users.length} of ${countOf(state.users.length, "account", "accounts")}`
    : "";
  state.changedId = null;
  if (users.length) return;

  byId("peopleEmpty").replaceChildren(...(state.loadError
    ? emptyMessage(null, state.loadError.isNetworkError ? "Can't reach the server" : "Couldn't load the users", state.loadError.message, button("Try again", load))
    : state.loaded ? emptyMessage("magnifier", "Nobody matches", null, button("Show everyone", showEveryone)) : emptyMessage(null, "Loading users")));
}

function showEveryone() {
  Object.assign(state, { search: "", show: "all" });
  byId("search").value = "";
  byId("show").value = "all";
  render();
}

async function load() {
  try {
    state.users = await AdminAPI.getUsers();
    state.loadError = null;
    state.loaded = true;
  } catch (error) {
    state.loadError = error;
  }
  render();
}

// ------------------------------------------------------------ manage dialog

function openManage(user) {
  state.managing = user;
  const isMe = user.id === state.me.id;
  const isFixed = isMe || user.isOwner;
  byId("manageTitle").textContent = user.name || user.email;
  byId("manageFacts").replaceChildren(
    ...[
      ["Email", user.email],
      ["Status", statusOf(user)],
      ["Joined", formatInstant(user.joinedAt)],
      ["Last active", user.lastActiveAt ? formatInstant(user.lastActiveAt) : "Never"],
      ["Entries", user.entries.toLocaleString("en-PK")],
      ["Total", formatMoney(user.total)],
    ].map(([term, value]) => h("div", {}, h("dt", {}, term), h("dd", {}, value))));

  byId("manageNote").textContent = isMe
    ? "Another admin has to change your role or block you"
    : user.isOwner ? "The owner is always an admin and can't be blocked"
    : user.blocked ? "They can't sign in. Their entries are kept"
    : "Blocking signs them out everywhere and keeps their entries";
  byId("manageError").hidden = true;
  byId("blockBtn").hidden = isFixed;
  byId("roleBtn").hidden = isFixed || !user.confirmed || (user.blocked && user.role !== "admin");
  byId("blockBtn").textContent = user.blocked ? "Unblock" : "Block";
  byId("blockBtn").className = user.blocked ? "btn" : "btn btn-danger";
  byId("roleBtn").textContent = user.role === "admin" ? "Remove as admin" : "Make admin";
  byId("manageActions").hidden = isFixed;
  byId("manageDialog").showModal();
}

async function change(changes, message) {
  const user = state.managing;
  const buttons = [byId("blockBtn"), byId("roleBtn")];
  buttons.forEach((item) => { item.disabled = true; });
  try {
    const updated = await AdminAPI.updateUser(user.id, changes);
    state.users = state.users.map((item) => (item.id === updated.id ? updated : item));
    state.changedId = updated.id;
    byId("manageDialog").close();
    render();
    (byId("peopleBody").querySelector(`[data-id="${CSS.escape(updated.id)}"]`) || byId("search")).focus();
    showToast(message);
  } catch (error) {
    byId("manageError").textContent = error.message;
    byId("manageError").hidden = false;
  } finally {
    buttons.forEach((item) => { item.disabled = false; });
  }
}

async function init() {
  wireDialogs();
  byId("filters").addEventListener("submit", (event) => event.preventDefault());
  byId("search").addEventListener("input", () => {
    state.search = byId("search").value.trim();
    render();
  });
  byId("show").addEventListener("change", () => {
    state.show = byId("show").value;
    render();
  });
  byId("blockBtn").addEventListener("click", () => {
    const { blocked, name, email } = state.managing;
    change({ blocked: !blocked }, `${blocked ? "Unblocked" : "Blocked"} ${name || email}`);
  });
  byId("roleBtn").addEventListener("click", () => {
    const { role, name, email } = state.managing;
    const isAdmin = role === "admin";
    change({ role: isAdmin ? "user" : "admin" }, `${name || email} is ${isAdmin ? "no longer" : "now"} an admin`);
  });
  render();
  state.me = await showTopbar();
  await load();
}

init().catch((error) => {
  state.loadError = error;
  render();
});
