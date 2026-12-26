// Rules for an expense. The rules for names, emails and passwords are in
// public/js/account-rules.js, which the browser uses too.

const PAYMENT_METHODS = ["Cash", "Card", "Bank Transfer", "Online"];

const LIMITS = {
    title: 200,
    category: 60,
    amount: 999999999999 // what the numeric(14,2) column can hold
};

module.exports = { PAYMENT_METHODS, LIMITS };
