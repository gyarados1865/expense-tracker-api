// Rules for an expense. The rules for names, emails and passwords are in
// public/js/account-rules.js, which the browser uses too.

const PAYMENT_METHODS = ["Cash", "Card", "Bank Transfer", "Online"];

const LIMITS = {
    title: 200,
    category: 60,
    amount: 999999999999 // what the numeric(14,2) column can hold
};

// Months in the admin figures start at midnight here.
const REPORT_TIME_ZONE = "Asia/Karachi";

module.exports = { PAYMENT_METHODS, LIMITS, REPORT_TIME_ZONE };
