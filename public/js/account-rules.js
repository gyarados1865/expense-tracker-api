/**
 * account-rules.js
 * What counts as a valid name, email, password and code. The sign-in pages
 * use it to explain a problem next to the field, and lib/auth.mjs uses the same
 * file to refuse the request. Each check returns a message, or null when fine.
 */
(function (root) {
  const PASSWORD_MIN = 8;
  const PASSWORD_MAX = 128;
  const NAME_MAX = 80;
  const CODE_LENGTH = 6;

  // They pass the letter-and-number rule but are the first ones anybody tries.
  const COMMON_PASSWORDS = [
    "password1", "password12", "password123", "passw0rd", "qwerty123", "qwerty12", "abc12345", "abcd1234",
    "1q2w3e4r", "1qaz2wsx", "admin123", "welcome1", "welcome123", "iloveyou1", "letmein1", "pakistan1", "pakistan123",
  ];

  const text = (value) => (typeof value === "string" ? value : "");

  function checkName(name) {
    const trimmed = text(name).trim();
    if (!trimmed || trimmed.includes("\0")) return "Enter your name";
    if (trimmed.length > NAME_MAX) return `Use at most ${NAME_MAX} characters`;
    return null;
  }

  function checkEmail(email) {
    const trimmed = text(email).trim();
    if (!trimmed) return "Enter your email address";
    if (trimmed.length > 254 || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(trimmed)) {
      return "Enter an address like name@example.com";
    }
    return null;
  }

  function checkNewPassword(password, email = "") {
    const value = text(password);
    if (!value) return "Choose a password";
    if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters`;
    if (value.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters`;
    // Anything outside the ASCII digits, spaces and symbols counts as a letter, so
    // Urdu works too. \p{L} would say it better, but phones can't all read it.
    const hasLetter = /[^\x00-\x40\x5b-\x60\x7b-\x7f]/.test(value);
    if (!hasLetter || !/\d/.test(value)) return "Include at least one letter and one number";
    const lower = value.toLowerCase();
    if (COMMON_PASSWORDS.includes(lower)) return "This password is too easy to guess";
    const address = text(email).trim().toLowerCase();
    if (address && (lower === address || lower === address.split("@")[0])) return "Don't use your email as the password";
    return null;
  }

  function checkPasswordsMatch(password, repeated) {
    if (!repeated) return "Type the password again";
    return password === repeated ? null : "The two passwords don't match";
  }

  function checkCode(code) {
    return /^\d{6}$/.test(text(code).trim()) ? null : `Enter the ${CODE_LENGTH}-digit code`;
  }

  const rules = {
    PASSWORD_MIN, PASSWORD_MAX, NAME_MAX, CODE_LENGTH,
    checkName, checkEmail, checkNewPassword, checkPasswordsMatch, checkCode,
  };
  if (typeof module === "object" && module.exports) module.exports = rules;
  else root.AccountRules = rules;
})(typeof window === "undefined" ? globalThis : window);
