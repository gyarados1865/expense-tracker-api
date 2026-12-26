// Adds up expenses for the charts, the calendar and the lists.
import { countEntries, dayTitle, formatMoney, monthKeyOf, monthTitle, roundMoney, shiftMonth, shortMonth, sumAmounts } from "./format";

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, so an axis reads cleanly. */
export function niceStep(rough) {
  const power = 10 ** Math.floor(Math.log10(rough));
  return Math.max([1, 2, 2.5, 5, 10].find((multiple) => multiple * power >= rough) * power, 1);
}

/** Rounds up to a figure that is easy to read, such as 50,000. */
export function roundUp(value) {
  const step = niceStep(Math.max(value, 100) / 10);
  return Math.ceil(value / step) * step;
}

/** [{ name, value }] for each category (or other field), highest first. */
export function totalsBy(field, expenses) {
  const totals = new Map();
  for (const expense of expenses) totals.set(expense[field], (totals.get(expense[field]) || 0) + expense.amount);
  return [...totals].map(([name, value]) => ({ name, value: roundMoney(value) })).sort((a, b) => b.value - a.value);
}

/** A Map of each day with spending to { value, count }. */
export function daysWithSpending(expenses) {
  const days = new Map();
  for (const { date, amount } of expenses) {
    const day = days.get(date) || { value: 0, count: 0 };
    days.set(date, { value: roundMoney(day.value + amount), count: day.count + 1 });
  }
  return days;
}

export function datesOf(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return Array.from({ length: new Date(year, month, 0).getDate() }, (_, index) => `${monthKey}-${String(index + 1).padStart(2, "0")}`);
}

export function dailyBars(monthKey, days) {
  return datesOf(monthKey).map((date, index) => {
    const { value, count } = days.get(date) || { value: 0, count: 0 };
    return {
      key: date, value,
      tick: index === 0 || (index + 1) % 5 === 0 ? String(index + 1) : "",
      label: `${dayTitle(date)}, ${formatMoney(value)}, ${countEntries(count)}`,
    };
  });
}

/** The last two years at most, which is as much as stays readable. */
export function monthlyBars({ first, last }, expenses) {
  const bars = [];
  for (let key = first; key <= last; key = shiftMonth(key, 1)) {
    const items = expenses.filter((expense) => monthKeyOf(expense.date) === key);
    const value = sumAmounts(items);
    bars.push({ key, value, tick: shortMonth(key), label: `${monthTitle(key)}, ${formatMoney(value)}, ${countEntries(items.length)}` });
  }
  const shown = bars.slice(-24);
  const every = Math.ceil(shown.length / 8);
  return shown.map((bar, index) => ({ ...bar, tick: (shown.length - 1 - index) % every ? "" : bar.tick }));
}

export function groupByDay(expenses) {
  const days = new Map();
  for (const expense of expenses) days.set(expense.date, [...(days.get(expense.date) || []), expense]);
  return [...days].map(([date, data]) => ({ date, data }));
}
