import { roundMoney } from "./format";

const LARGEST = 999999999999;

/** Reads "1,250.50" as typed. NaN when it is not a number. */
export const parseAmount = (text) => (/^\s*\d[\d,]*(\.\d+)?\s*$|^\s*\.\d+\s*$/.test(text) ? Number(text.replace(/,/g, "")) : NaN);

export function checkAmount(text) {
  if (!text.trim()) return "Enter an amount";
  const amount = parseAmount(text);
  if (!Number.isFinite(amount)) return "Enter a number like 1200 or 99.50";
  if (roundMoney(amount) < 0.01) return "Amount must be more than zero";
  return amount > LARGEST ? "Amount is too large" : null;
}
