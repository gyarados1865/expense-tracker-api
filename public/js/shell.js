/**
 * shell.js
 * The bar at the top of every signed-in page: pages, theme and account menu.
 */

const PAGES = [{ id: "book", href: "/", label: "Book" }];

async function signOut() {
  await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  window.location.assign("/login");
}

function accountMenu(user) {
  const menu = h("div", { class: "menu", id: "accountMenu", popover: "auto" },
    h("p", { class: "menu-who" }, h("b", {}, user.name || user.email), user.name ? user.email : null),
    h("button", { type: "button", class: "menu-item", onclick: signOut }, icon("signout"), "Sign out")
  );
  const opener = h("button", {
    type: "button", class: "avatar", popovertarget: "accountMenu", "aria-label": `Account, ${user.name || user.email}`,
  }, (user.name || user.email).trim().charAt(0).toUpperCase());
  return h("div", { class: "account-menu" }, opener, menu);
}

/** Fills the top bar and returns the signed-in user. `action` is the page's main button. */
async function showTopbar(action) {
  const root = document.getElementById("topbar");
  const user = await AccountAPI.me();
  root.replaceChildren(
    h("div", { class: "topbar-inner" },
      h("a", { class: "brand", href: "/" }, h("img", { src: "favicon.svg", alt: "", width: 20, height: 20 }), "ExpenseTracker"),
      h("nav", { class: "nav", "aria-label": "Pages" },
        PAGES.map(({ id, href, label }) =>
          h("a", { href, "aria-current": id === root.dataset.page ? "page" : null }, label))),
      h("button", { type: "button", class: "btn btn-icon btn-bare", "data-theme-toggle": "", "aria-label": "Switch theme" },
        h("span", { class: "icon-sun" }, icon("sun")), h("span", { class: "icon-moon" }, icon("moon"))),
      action,
      accountMenu(user)
    )
  );
  return user;
}
