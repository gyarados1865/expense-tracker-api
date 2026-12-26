/**
 * budget-rules.js
 * Works out how a month stands against its budget. The website and the mobile
 * app both use it. Months are "2026-07" and days "2026-07-22".
 */
(function (root) {
  const round = (value) => Math.round(value * 100) / 100;

  function budgetStatus(budget, spent, monthKey, today) {
    const [year, month] = monthKey.split("-").map(Number);
    const days = new Date(year, month, 0).getDate();
    const thisMonth = today.slice(0, 7);
    const isCurrent = monthKey === thisMonth;
    const dayOfMonth = Number(today.slice(8));
    const daysLeft = isCurrent ? days - dayOfMonth + 1 : monthKey > thisMonth ? days : 0;
    const left = round(budget - spent);
    const exact = (spent / budget) * 100;
    // Rounding may not say 100% while money is left, or 0% once some is spent.
    const percent = exact > 0 && exact < 1 ? 1 : exact < 100 ? Math.min(Math.round(exact), 99) : Math.round(exact);
    return {
      percent,
      left,
      isOver: left < 0,
      isCurrent,
      daysLeft,
      perDay: left > 0 && daysLeft ? Math.floor(left / daysLeft) : 0,
      // How much of the month has passed, to compare the spending with.
      monthPercent: isCurrent ? (dayOfMonth / days) * 100 : null,
    };
  }

  if (typeof module === "object" && module.exports) module.exports = { budgetStatus };
  else root.budgetStatus = budgetStatus;
})(typeof window === "undefined" ? globalThis : window);
