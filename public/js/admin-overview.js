/**
 * admin-overview.js
 * Figures for all users together: sign-ups, activity and money per month.
 */

const MEASURES = {
  signups: { title: "Sign-ups by month", empty: "No sign-ups", say: (n) => countOf(n, "sign-up", "sign-ups") },
  active: { title: "Active users by month", empty: "Nobody added an entry", say: (n) => countOf(n, "active user", "active users") },
  entries: { title: "Entries added by month", empty: "No entries added", say: countEntries },
  amount: { title: "Money recorded by month", empty: "No entries added", say: (n) => formatMoney(n) },
};
const NEWEST_SHOWN = 6;

const state = { activity: null, users: [], months: 6, measure: "signups" };
createKhata(byId("khata"), "All books");
const wholeNumber = (value) => value.toLocaleString("en-PK", { maximumFractionDigits: 0 });

function renderChart() {
  const measure = MEASURES[state.measure];
  document.querySelectorAll("[data-months]").forEach((control) => {
    control.setAttribute("aria-pressed", String(Number(control.dataset.months) === state.months));
  });
  document.querySelectorAll("[data-measure]").forEach((control) => {
    control.setAttribute("aria-pressed", String(control.dataset.measure === state.measure));
  });
  byId("chartTitle").textContent = measure.title;
  renderBarChart(byId("chart"), {
    bars: state.activity.months.slice(-state.months).map((line) => ({
      key: line.month,
      tick: parseIsoDate(`${line.month}-01`).toLocaleDateString(DATE_LOCALE, { month: "short" }),
      name: monthTitle(line.month),
      value: line[state.measure],
    })),
    describe: (bar) => [measure.say(bar.value), bar.name],
    emptyText: `${measure.empty} in the last ${state.months} months`,
  });
}

function render() {
  const { totals, months } = state.activity;
  const thisMonth = months[months.length - 1];

  tweenFigure(byId("users"), totals.users, wholeNumber);
  byId("usersNote").textContent = totals.unconfirmed
    ? `${countOf(totals.unconfirmed, "more person hasn't", "more people haven't")} confirmed their email`
    : "Everyone has confirmed their email";
  byId("newUsers").textContent = wholeNumber(thisMonth.signups);
  byId("activeUsers").textContent = wholeNumber(thisMonth.active);
  byId("entries").textContent = wholeNumber(totals.entries);
  byId("amount").textContent = formatMoney(totals.amount);
  renderChart();

  byId("newest").replaceChildren(...state.users.slice(0, NEWEST_SHOWN).map((user) =>
    h("li", {},
      h("span", { class: "truncate" }, user.name || user.email),
      h("span", { class: "quiet" }, formatInstant(user.joinedAt)))));
}

async function load() {
  try {
    [state.activity, state.users] = await Promise.all([AdminAPI.getActivity(), AdminAPI.getUsers()]);
    byId("loadError").hidden = true;
    byId("content").hidden = false;
    render();
  } catch (error) {
    byId("content").hidden = true;
    byId("loadError").hidden = false;
    byId("loadError").replaceChildren(...emptyMessage(
      error.isNetworkError ? "Can't reach the server" : "Couldn't load the overview", error.message, button("Try again", load)));
  }
}

async function init() {
  document.querySelectorAll("[data-months]").forEach((control) => {
    control.addEventListener("click", () => {
      state.months = Number(control.dataset.months);
      renderChart();
    });
  });
  document.querySelectorAll("[data-measure]").forEach((control) => {
    control.addEventListener("click", () => {
      state.measure = control.dataset.measure;
      renderChart();
    });
  });
  await showTopbar();
  await load();
}

init().catch(() => load());
