// The same files the website uses.
import AccountRules from "../../../public/js/account-rules";
import { budgetStatus } from "../../../public/js/budget-rules";
import { categoryLook } from "../../../public/js/categories";

export default AccountRules;
export { budgetStatus, categoryLook };

export const PAYMENT_ICONS = { Cash: "banknote", Card: "credit-card", "Bank Transfer": "landmark", Online: "smartphone" };
export const PAYMENT_METHODS = Object.keys(PAYMENT_ICONS);
export const SUGGESTED_CATEGORIES = [
  "Food", "Transport", "Utilities", "Entertainment", "Health", "Shopping", "Rent", "Other",
];
