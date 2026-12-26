import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api";
import { currentMonthKey, monthKeyOf } from "./format";
import { SUGGESTED_CATEGORIES } from "./rules";

const BookContext = createContext(null);

/** Newest day first, and within a day the entry added last on top. */
function newestFirst(expenses) {
  return [...expenses].reverse().sort((a, b) => b.date.localeCompare(a.date));
}

/** The signed-in user's expenses and budget, shared by all screens. */
export function BookProvider({ children }) {
  const [expenses, setExpenses] = useState(null); // null until the first load
  const [budget, setBudget] = useState(null); // the amount for a month, or null
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState("month"); // "month" or "all"
  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [changedId, setChangedId] = useState(null);
  const [coins, setCoins] = useState(1); // grows with each new entry, and drops a coin into the wallet

  const load = useCallback(async () => {
    try {
      const [all, { amount }] = await Promise.all([apiRequest("GET", "/expenses"), apiRequest("GET", "/budget")]);
      const sorted = newestFirst(all);
      setExpenses(sorted);
      setBudget(amount);
      setError(null);
      return sorted;
    } catch (problem) {
      setError(problem.message);
      return null;
    }
  }, []);

  useEffect(() => {
    // Open on the newest month that has an entry.
    load().then((sorted) => {
      if (sorted?.length) setMonthKey(monthKeyOf(sorted[0].date));
    });
  }, [load]);

  const save = useCallback(async (id, expense) => {
    const saved = id
      ? (await apiRequest("PUT", `/expenses/${id}`, expense)).expense
      : await apiRequest("POST", "/expenses", expense);
    setExpenses((current) => newestFirst(
      id ? [...current].reverse().map((item) => (item.id === id ? saved : item)) : [...[...current].reverse(), saved]));
    setMonthKey(monthKeyOf(saved.date));
    setChangedId(saved.id);
    if (!id) setCoins((count) => count + 1);
  }, []);

  const remove = useCallback(async (id) => {
    await apiRequest("DELETE", `/expenses/${id}`);
    setExpenses((current) => current.filter((item) => item.id !== id));
  }, []);

  /** amount: rupees for a month, or null for no budget. */
  const saveBudget = useCallback(async (amount) => {
    setBudget((await apiRequest("PUT", "/budget", { amount })).amount);
  }, []);

  /** Those used most often first, then the suggestions. */
  const categories = useMemo(() => {
    const uses = new Map();
    for (const { category } of expenses || []) uses.set(category, (uses.get(category) || 0) + 1);
    const used = [...uses].sort((a, b) => b[1] - a[1]).map(([name]) => name);
    return [...new Set([...used, ...SUGGESTED_CATEGORIES])];
  }, [expenses]);

  const value = {
    expenses, error, load, save, remove, categories, budget, saveBudget, period, setPeriod, monthKey, setMonthKey, changedId, coins,
  };
  return <BookContext value={value}>{children}</BookContext>;
}

export const useBook = () => useContext(BookContext);
