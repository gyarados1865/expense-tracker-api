import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api";
import { currentMonthKey, monthKeyOf } from "./format";
import { SUGGESTED_CATEGORIES } from "./rules";

const BookContext = createContext(null);

/** Newest day first, and within a day the entry added last on top. */
function newestFirst(expenses) {
  return [...expenses].reverse().sort((a, b) => b.date.localeCompare(a.date));
}

/** The signed-in user's expenses, shared by all screens. */
export function BookProvider({ children }) {
  const [expenses, setExpenses] = useState(null); // null until the first load
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState("month"); // "month" or "all"
  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [changedId, setChangedId] = useState(null);

  const load = useCallback(async () => {
    try {
      const sorted = newestFirst(await apiRequest("GET", "/expenses"));
      setExpenses(sorted);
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
  }, []);

  const remove = useCallback(async (id) => {
    await apiRequest("DELETE", `/expenses/${id}`);
    setExpenses((current) => current.filter((item) => item.id !== id));
  }, []);

  const categories = useMemo(() => {
    const used = [...new Set((expenses || []).map((item) => item.category))].sort((a, b) => a.localeCompare(b));
    return [...new Set([...used, ...SUGGESTED_CATEGORIES])];
  }, [expenses]);

  const value = { expenses, error, load, save, remove, categories, period, setPeriod, monthKey, setMonthKey, changedId };
  return <BookContext value={value}>{children}</BookContext>;
}

export const useBook = () => useContext(BookContext);
