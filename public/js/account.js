/**
 * account.js
 * Name and password of the signed-in user.
 */

function savedMessage() {
  const node = h("p", { class: "note", role: "status" });
  return { node, show: (text) => { node.textContent = text; } };
}

function showName(user) {
  const saved = savedMessage();
  const { form } = createForm({
    fields: [fields.name(user.name)],
    submitLabel: "Save name",
    onSubmit: async ({ name }) => {
      saved.show("");
      await authRequest("/update-user", { name: name.trim() });
      await showTopbar();
      saved.show("Name saved");
    },
  });
  form.append(saved.node);
  byId("nameForm").replaceChildren(form);
}

function showPassword(user, hasPassword) {
  if (!hasPassword) {
    byId("passwordForm").replaceChildren(
      h("p", {}, "You sign in without a password. You can add one, and we email you a code to make sure it's you"),
      h("p", {}, h("a", { class: "btn", href: `/reset?email=${encodeURIComponent(user.email)}` }, "Add a password")));
    return;
  }

  const saved = savedMessage();
  const { form } = createForm({
    fields: [fields.currentPassword("currentPassword", "Current password"), fields.newPassword("New password"), fields.repeatPassword()],
    submitLabel: "Change password",
    context: { email: user.email },
    onSubmit: async ({ currentPassword, password }) => {
      saved.show("");
      await authRequest("/change-password", { currentPassword, newPassword: password, revokeOtherSessions: true });
      showPassword(user, true);
      byId("passwordForm").querySelector("[role=status]").textContent = "Password changed. Other devices are signed out";
    },
  });
  form.append(saved.node);
  byId("passwordForm").replaceChildren(form);
}

async function init() {
  const user = await showTopbar();
  byId("email").textContent = user.email;
  showName(user);
  const methods = await authRequest("/list-accounts", null, "GET");
  const names = { credential: "Password", google: "Google" };
  byId("methods").textContent = [...methods.map(({ providerId }) => names[providerId] || providerId), "Code by email"].join(", ");
  showPassword(user, methods.some(({ providerId }) => providerId === "credential"));
}

init().catch((error) => {
  byId("content").replaceChildren(h("div", { class: "card empty" },
    ...emptyMessage("Couldn't load your account", error.message, button("Try again", () => window.location.reload()))));
});
