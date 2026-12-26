/**
 * forms.js
 * Fields that explain what is wrong with them, and requests to the sign-in
 * routes. Used by the sign-in pages and the account page.
 */

// ------------------------------------------------------------ requests

class SignInError extends Error {
  constructor(message, { code, field } = {}) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

/** Better Auth's messages are written for developers, so say it our way. */
const ERROR_TEXT = {
  INVALID_EMAIL_OR_PASSWORD: ["password", "The email or password is wrong"],
  INVALID_EMAIL: ["email", "Enter an address like name@example.com"],
  OTP_EXPIRED: ["otp", "This code has expired. Send a new one"],
  INVALID_OTP: ["otp", "That code isn't right"],
  TOO_MANY_ATTEMPTS: ["otp", "Too many wrong tries. Send a new code"],
  PASSWORD_TOO_SHORT: ["password", `Use at least ${AccountRules.PASSWORD_MIN} characters`],
  PASSWORD_TOO_LONG: ["password", `Use at most ${AccountRules.PASSWORD_MAX} characters`],
  USER_NOT_FOUND: ["otp", "That code isn't right"],
  INVALID_PASSWORD: ["currentPassword", "This isn't your current password"],
  MAIL_NOT_SENT: [null, "We couldn't send the email. Try again in a few minutes"],
};

async function authRequest(path, body, method = "POST") {
  let response;
  try {
    response = await fetch(`/api/auth${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new SignInError("Can't reach the server. Check your connection and try again");
  }

  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  if (response.status === 429) {
    const seconds = Number(response.headers.get("X-Retry-After")) || 60;
    throw new SignInError(`Too many tries. Wait ${seconds} ${seconds === 1 ? "second" : "seconds"} and try again`);
  }
  const [field, message] = ERROR_TEXT[data.code] || [data.field, data.message];
  // A 5xx message can describe the server's insides, so it isn't shown.
  const isInternal = response.status >= 500 && !ERROR_TEXT[data.code];
  const shown = isInternal ? "Something went wrong on our side. Try again in a moment" : message;
  throw new SignInError(shown || "That didn't work. Try again", { code: data.code, field });
}

// ------------------------------------------------------------ building forms

/** check(value, allValues) returns a message, or null when the value is fine. */
function createField({ name, label, type = "text", check, hint, ...attributes }) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const input = h("input", {
    class: "control", id: name, name, type,
    "aria-describedby": hint ? `${errorId} ${hintId}` : errorId,
    ...attributes,
  });
  const error = h("p", { class: "field-error", id: errorId, "aria-live": "polite" });
  const box = h("div", { class: "input-box" }, input);

  if (type === "password") {
    const toggle = h("button", {
      type: "button", class: "btn btn-icon btn-bare", "aria-label": "Show password", "aria-pressed": "false",
      onclick: () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        toggle.setAttribute("aria-pressed", String(show));
        toggle.replaceChildren(icon(show ? "eye-off" : "eye"));
        input.focus();
      },
    }, icon("eye"));
    box.append(toggle);
  }

  const setError = (message) => {
    error.textContent = message || "";
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  };

  return {
    name, input, check, setError,
    hasError: () => input.hasAttribute("aria-invalid"),
    node: h("div", { class: "field" },
      h("label", { for: name }, label), box,
      hint ? h("p", { class: "field-hint", id: hintId }, hint) : null, error),
  };
}

const fields = {
  name: (value = "") => createField({
    name: "name", label: "Name", autocomplete: "name", value, check: AccountRules.checkName,
  }),
  email: (value = "") => createField({
    name: "email", label: "Email", type: "email", autocomplete: "email", inputmode: "email",
    autocapitalize: "none", spellcheck: "false", value, check: AccountRules.checkEmail,
  }),
  currentPassword: (name = "password", label = "Password") => createField({
    name, label, type: "password", autocomplete: "current-password",
    check: (value) => (value ? null : "Enter your password"),
  }),
  newPassword: (label = "Password") => createField({
    name: "password", label, type: "password", autocomplete: "new-password",
    hint: `At least ${AccountRules.PASSWORD_MIN} characters, with a letter and a number`,
    check: (value, all) => AccountRules.checkNewPassword(value, all.email),
  }),
  repeatPassword: () => createField({
    name: "repeat", label: "Repeat password", type: "password", autocomplete: "new-password",
    check: (value, all) => AccountRules.checkPasswordsMatch(all.password, value),
  }),
  otp: () => createField({
    name: "otp", label: "6-digit code", autocomplete: "one-time-code", inputmode: "numeric",
    maxlength: AccountRules.CODE_LENGTH, class: "control code-input", check: AccountRules.checkCode,
  }),
};

function createForm({ fields: list, submitLabel, onSubmit, context = {} }) {
  const problem = h("p", { class: "form-problem", role: "alert", hidden: true });
  const submit = h("button", { type: "submit", class: "btn btn-primary btn-wide" }, submitLabel);
  const values = () => ({ ...context, ...Object.fromEntries(list.map(({ name, input }) => [name, input.value])) });
  const byName = (name) => list.find((field) => field.name === name);

  function showProblem(message, ...extra) {
    problem.replaceChildren(message, ...extra);
    problem.hidden = !message;
  }

  function showError(error) {
    const field = byName(error.field);
    if (!field) return showProblem(error.message);
    field.setError(error.message);
    field.input.focus();
  }

  // Wait until someone leaves a field before pointing out a problem, then
  // clear it as soon as it is fixed.
  for (const field of list) {
    field.input.addEventListener("blur", () => {
      if (field.input.value) field.setError(field.check(field.input.value, values()));
    });
    field.input.addEventListener("input", () => {
      if (field.hasError()) field.setError(field.check(field.input.value, values()));
      const repeat = byName("repeat");
      if (field.name === "password" && repeat?.hasError()) repeat.setError(repeat.check(repeat.input.value, values()));
    });
  }

  const form = h("form", {
    class: "stack", novalidate: true,
    onsubmit: async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      showProblem("");
      const current = values();
      list.forEach((field) => field.setError(field.check(field.input.value, current)));
      const firstWrong = list.find((field) => field.hasError());
      if (firstWrong) return firstWrong.input.focus();

      submit.disabled = true;
      try {
        await onSubmit(current);
      } catch (error) {
        if (!(error instanceof SignInError)) console.error(error);
        showError(error instanceof SignInError ? error : new SignInError("Something went wrong. Try again"));
      } finally {
        submit.disabled = false;
      }
    },
  }, list.map((field) => field.node), problem, submit);

  return { form, showProblem, showError };
}
