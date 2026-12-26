/**
 * sign-in.js
 * The forms on /login, /signup and /reset, and the step that asks for a code.
 * Every field is checked here first and again on the server; either way the
 * problem is explained next to the field it belongs to.
 */

const RESEND_WAIT_SECONDS = 60;
const DEFAULT_LABEL = "ExpenseTracker";

const view = document.getElementById("view");
const book = createKhata(document.getElementById("khata"), DEFAULT_LABEL);
const query = new URLSearchParams(window.location.search);
let options = { google: false, codesInTerminal: false };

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
};

async function authRequest(path, body) {
  let response;
  try {
    response = await fetch(`/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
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
  const shown = response.status >= 500 ? "Something went wrong on our side. Try again in a moment" : message;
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
  name: () => createField({ name: "name", label: "Name", autocomplete: "name", check: AccountRules.checkName }),
  email: (value = "") => createField({
    name: "email", label: "Email", type: "email", autocomplete: "email", inputmode: "email",
    autocapitalize: "none", spellcheck: "false", value, check: AccountRules.checkEmail,
  }),
  currentPassword: () => createField({
    name: "password", label: "Password", type: "password", autocomplete: "current-password",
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
    if (error.code === "EMAIL_TAKEN") {
      showProblem("Is it yours? ", h("a", { href: "/login" }, "Sign in"), " or ", h("a", { href: "/reset" }, "set a new password"));
    }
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

function showView(title, intro, ...content) {
  view.replaceChildren(h("h1", {}, title), intro ? h("p", { class: "sign-in-intro" }, intro) : "", ...content.filter(Boolean));
  view.querySelector("input:not([value]), input[value='']")?.focus();
}

function linkButton(label, onclick) {
  return h("button", { type: "button", class: "link", onclick }, label);
}

function googleButton() {
  if (!options.google) return null;
  const problem = h("p", { class: "form-problem", role: "alert", hidden: true });
  const start = async () => {
    try {
      const { url } = await authRequest("/sign-in/social", {
        provider: "google", callbackURL: nextPage(), errorCallbackURL: "/login",
      });
      window.location.assign(url);
    } catch (error) {
      problem.textContent = error.message;
      problem.hidden = false;
    }
  };
  return h("div", { class: "stack" },
    h("button", { type: "button", class: "btn btn-wide", onclick: start },
      h("img", { src: "google.svg", alt: "", width: 18, height: 18 }), "Continue with Google"),
    problem,
    h("p", { class: "or" }, "or"));
}

// ------------------------------------------------------------ after signing in

/** Only a path on this site, so a link can't send someone elsewhere. */
function nextPage() {
  const next = query.get("next") || "/";
  const url = new URL(next, window.location.origin);
  const isPage = url.origin === window.location.origin && next.startsWith("/");
  const isSignIn = /^\/(login|signup|reset)\b/.test(url.pathname); // would lead straight back here
  return isPage && !isSignIn ? url.pathname : "/";
}

async function enter() {
  await book.open();
  window.location.replace(nextPage());
}

// ------------------------------------------------------------ views

function resendLink(send, showProblem) {
  const node = h("p", { class: "note" });
  let timer;
  const wait = (seconds) => {
    clearInterval(timer);
    const tick = () => {
      if (seconds > 0) return node.replaceChildren(`You can send a new code in ${seconds--} s`);
      clearInterval(timer);
      node.replaceChildren("No code? ", linkButton("Send a new one", async () => {
        try {
          await send();
          showProblem("");
          wait(RESEND_WAIT_SECONDS);
        } catch (error) {
          showProblem(error.message);
        }
      }));
    };
    tick();
    timer = setInterval(tick, 1000);
  };
  wait(RESEND_WAIT_SECONDS);
  return node;
}

function sentTo(email) {
  return options.codesInTerminal
    ? `No mail account is set up, so the code for ${email} is printed in the server's terminal`
    : `We sent it to ${email}. It works for 5 minutes`;
}

/** type is "sign-in" or "email-verification" */
function showCodeView({ email, type, back }) {
  const otp = fields.otp();
  const { form, showProblem } = createForm({
    fields: [otp],
    submitLabel: "Continue",
    onSubmit: async (values) => {
      const path = type === "sign-in" ? "/sign-in/email-otp" : "/email-otp/verify-email";
      await authRequest(path, { email, otp: values.otp.trim() });
      await enter();
    },
  });
  otp.input.addEventListener("input", () => {
    otp.input.value = otp.input.value.replace(/\D/g, "");
    if (otp.input.value.length === AccountRules.CODE_LENGTH) form.requestSubmit();
  });
  showView("Enter your code", sentTo(email), form,
    resendLink(() => authRequest("/email-otp/send-verification-otp", { email, type }), showProblem),
    h("p", { class: "note" }, linkButton("Use a different email", back)));
}

function showLogin(email = "") {
  const { form } = createForm({
    fields: [fields.email(email), fields.currentPassword()],
    submitLabel: "Sign in",
    onSubmit: async ({ email: typed, password }) => {
      const address = typed.trim();
      try {
        await authRequest("/sign-in/email", { email: address, password });
      } catch (error) {
        // The password was right but the address was never confirmed. The
        // server has just sent a new code for it.
        if (error.code !== "EMAIL_NOT_VERIFIED") throw error;
        return showCodeView({ email: address, type: "email-verification", back: () => showLogin() });
      }
      await enter();
    },
  });
  form.querySelector(".field:nth-child(2) label").after(h("a", { class: "field-link", href: "/reset" }, "Forgot password"));

  showView("Sign in", null, googleButton(), form,
    h("p", { class: "note" }, linkButton("Email me a code instead", () => showCodeLogin(form.elements.email.value.trim()))),
    h("p", { class: "note" }, "New here? ", h("a", { href: "/signup" }, "Create an account")));
}

function showCodeLogin(email = "") {
  const { form } = createForm({
    fields: [fields.email(email)],
    submitLabel: "Send code",
    onSubmit: async ({ email: typed }) => {
      const address = typed.trim();
      await authRequest("/email-otp/send-verification-otp", { email: address, type: "sign-in" });
      showCodeView({ email: address, type: "sign-in", back: () => showCodeLogin() });
    },
  });
  showView("Sign in with a code", "We email you a 6-digit code. If you're new, it also creates your account", form,
    h("p", { class: "note" }, linkButton("Use a password instead", () => showLogin(form.elements.email.value.trim()))));
}

function showSignup() {
  const name = fields.name();
  // The label on the book takes the name as it is typed.
  name.input.addEventListener("input", () => {
    book.write(name.input.value.trim().slice(0, 24) || DEFAULT_LABEL);
  });
  const { form } = createForm({
    fields: [name, fields.email(), fields.newPassword(), fields.repeatPassword()],
    submitLabel: "Create account",
    onSubmit: async (values) => {
      const email = values.email.trim();
      await authRequest("/sign-up/email", { name: values.name.trim(), email, password: values.password });
      showCodeView({ email, type: "email-verification", back: showSignup });
    },
  });
  showView("Create an account", null, googleButton(), form,
    h("p", { class: "note" }, "Admins can see your name, email and totals, never your entries"),
    h("p", { class: "note" }, "Already have an account? ", h("a", { href: "/login" }, "Sign in")));
}

function showReset(startEmail = "") {
  const { form } = createForm({
    fields: [fields.email(startEmail)],
    submitLabel: "Send code",
    onSubmit: async ({ email: typed }) => {
      const email = typed.trim();
      await authRequest("/email-otp/request-password-reset", { email });
      showNewPassword(email);
    },
  });
  showView("Set a new password", "We email you a code to make sure it's you", form,
    h("p", { class: "note" }, h("a", { href: "/login" }, "Back to sign in")));
}

function showNewPassword(email) {
  const { form, showProblem } = createForm({
    fields: [fields.otp(), fields.newPassword("New password"), fields.repeatPassword()],
    submitLabel: "Save password",
    context: { email },
    onSubmit: async (values) => {
      await authRequest("/email-otp/reset-password", { email, otp: values.otp.trim(), password: values.password });
      await authRequest("/sign-in/email", { email, password: values.password });
      await enter();
    },
  });
  const intro = options.codesInTerminal ? sentTo(email) : `If ${email} has an account, we sent it a code. It works for 5 minutes`;
  showView("Set a new password", intro, form,
    resendLink(() => authRequest("/email-otp/request-password-reset", { email }), showProblem),
    h("p", { class: "note" }, linkButton("Use a different email", () => showReset())));
}

// ------------------------------------------------------------ start

async function start() {
  const [optionsReply, me] = await Promise.all([
    fetch("/api/sign-in-options").catch(() => null),
    fetch("/api/me").catch(() => null),
  ]);
  if (me?.ok) return window.location.replace(nextPage());
  if (optionsReply?.ok) options = await optionsReply.json();

  ({ login: showLogin, signup: showSignup, reset: showReset })[view.dataset.start]();

  // Google sends people back here with ?error= when it didn't work out.
  if (query.has("error")) {
    const isBlocked = /blocked/i.test(query.get("error"));
    view.querySelector("h1").after(h("p", { class: "form-problem", role: "alert" },
      isBlocked ? "This account has been blocked by an admin" : "Google sign-in didn't finish. Try again or use your email"));
  }
}

start();
