/**
 * sign-in.js
 * The forms on /login, /signup and /reset, and the step that asks for a code.
 * Every field is checked here first and again on the server; either way the
 * problem is explained next to the field it belongs to.
 */

const RESEND_WAIT_SECONDS = 60;
const HEADLINE = "See where every rupee goes";

const view = byId("view");
const query = new URLSearchParams(window.location.search);
let options = { google: false, codesInTerminal: false };

// ------------------------------------------------------------ the lime panel

/** The object in the middle of the panel: the wallet, or a picture that fits the step. */
const art = (() => {
  let shown = null;
  let wallet = null;

  return {
    show(name) {
      if (name === shown) return;
      shown = name;
      if (name === "wallet") {
        const root = h("div", { class: "wallet" });
        byId("artMain").replaceChildren(root);
        wallet = createWallet(root);
      } else {
        byId("artMain").replaceChildren(h("img", { src: `/images/${name}.webp`, alt: "" }));
      }
    },

    /** Drops a coin into the wallet on the way in. Never holds anyone up for long. */
    async enter() {
      art.show("wallet");
      await Promise.race([wallet.drop(), new Promise((resolve) => setTimeout(resolve, 1200))]);
    },
  };
})();

/** The pieces drift a little with the pointer, the near ones further. */
function followPointer() {
  const stage = byId("artStage");
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !canAnimate()) return;
    stage.style.setProperty("--x", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
    stage.style.setProperty("--y", ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
  }, { passive: true });
}

// ------------------------------------------------------------ building views

/** picture is what the lime panel shows with the form: "wallet", "envelope" or "padlock". */
function showView(picture, title, intro, ...content) {
  art.show(picture);
  byId("artLine").textContent = HEADLINE;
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
      h("img", { src: "/google.svg", alt: "", width: 18, height: 18 }), "Continue with Google"),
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
  await art.enter();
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
  showView("envelope", "Enter your code", sentTo(email), form,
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

  showView("wallet", "Sign in", null, googleButton(), form,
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
  showView("envelope", "Sign in with a code", "We email you a 6-digit code. If you're new, it also creates your account", form,
    h("p", { class: "note" }, linkButton("Use a password instead", () => showLogin(form.elements.email.value.trim()))));
}

function showSignup() {
  const name = fields.name();
  // The headline speaks to them by name as it is typed.
  name.input.addEventListener("input", () => {
    const typed = name.input.value.trim().slice(0, 24);
    byId("artLine").textContent = typed ? `${typed}, see where every rupee goes` : HEADLINE;
  });
  const { form, showProblem } = createForm({
    fields: [name, fields.email(), fields.newPassword(), fields.repeatPassword()],
    submitLabel: "Create account",
    onSubmit: async (values) => {
      const email = values.email.trim();
      try {
        await authRequest("/sign-up/email", { name: values.name.trim(), email, password: values.password });
      } catch (error) {
        if (error.code === "EMAIL_TAKEN") {
          showProblem("Is it yours? ", h("a", { href: "/login" }, "Sign in"), " or ", h("a", { href: "/reset" }, "set a new password"));
        }
        throw error;
      }
      showCodeView({ email, type: "email-verification", back: showSignup });
    },
  });
  showView("wallet", "Create an account", null, googleButton(), form,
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
  showView("padlock", "Set a new password", "We email you a code to make sure it's you", form,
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
  showView("padlock", "Set a new password", intro, form,
    resendLink(() => authRequest("/email-otp/request-password-reset", { email }), showProblem),
    h("p", { class: "note" }, linkButton("Use a different email", () => showReset())));
}

// ------------------------------------------------------------ start

async function start() {
  followPointer();
  const [optionsReply, me] = await Promise.all([
    fetch("/api/sign-in-options").catch(() => null),
    fetch("/api/me").catch(() => null),
  ]);
  // Someone who is signed in may still come here to add a password.
  if (me?.ok && view.dataset.start !== "reset") return window.location.replace(nextPage());
  if (optionsReply?.ok) options = await optionsReply.json();

  ({ login: showLogin, signup: showSignup, reset: () => showReset(query.get("email") || "") })[view.dataset.start]();

  // Google sends people back here with ?error= when it didn't work out.
  if (query.has("error")) {
    const isBlocked = /blocked/i.test(query.get("error"));
    view.querySelector("h1").after(h("p", { class: "form-problem", role: "alert" },
      isBlocked ? "This account has been blocked by an admin" : "Google sign-in didn't finish. Try again or use your email"));
  }
}

start();
