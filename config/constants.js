// Rules for an expense. The rules for names, emails and passwords are in
// public/js/account-rules.js, which the browser uses too.

const PAYMENT_METHODS = ["Cash", "Card", "Bank Transfer", "Online"];

const LIMITS = {
    title: 200,
    category: 60,
    amount: 999999999999 // what the numeric(14,2) column can hold
};

// The codes leave through one Gmail account, which may send about 500 mails a
// day. This keeps anyone from flooding an address or using all of them up.
const CODES_PER_HOUR = { address: 6, visitor: 20 };

// Months in the admin figures start at midnight here.
const REPORT_TIME_ZONE = "Asia/Karachi";

module.exports = { PAYMENT_METHODS, LIMITS, CODES_PER_HOUR, REPORT_TIME_ZONE };
