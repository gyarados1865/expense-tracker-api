/**
 * shell.js
 * The bar at the top of every signed-in page: pages, theme and account menu.
 * User pages and admin pages are two areas, each with its own links.
 */

const AREAS = {
  user: [
    { id: "book", href: "/", label: "Book" },
    { id: "trends", href: "/trends", label: "Trends" },
  ],
  admin: [
    { id: "overview", href: "/admin", label: "Overview" },
    { id: "users", href: "/admin/users", label: "Users" },
  ],
};

async function signOut() {
  try {
    await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  } finally {
    window.location.assign("/login");
  }
}

function menuLink(href, label, iconName) {
  return h("a", { class: "menu-item", href }, icon(iconName), label);
}

function accountMenu(user, area) {
  const label = user.name || user.email;
  const menu = h("div", { class: "menu", id: "accountMenu", popover: "auto" },
    h("p", { class: "menu-who" }, h("b", {}, label), user.name ? user.email : null),
    menuLink("/account", "Account", "user"),
    user.role !== "admin" ? null
      : area === "admin" ? menuLink("/", "My book", "book") : menuLink("/admin", "Admin pages", "shield"),
    h("button", { type: "button", class: "menu-item", onclick: signOut }, icon("signout"), "Sign out")
  );
  const opener = h("button", {
    type: "button", class: "avatar", popovertarget: "accountMenu", "aria-label": `Account, ${label}`,
  }, [...label.trim()][0].toUpperCase());
  return h("div", { class: "account-menu" }, opener, menu);
}

/**
 * Fills the top bar and returns the signed-in user. `action` is the page's
 * main button. Someone who isn't an admin is sent from an admin page to
 * their book; the API refuses them as well.
 */
async function showTopbar(action = null) {
  const root = document.getElementById("topbar");
  const { page, area = "user" } = root.dataset;
  const user = await AccountAPI.me();
  if (area === "admin" && user.role !== "admin") {
    window.location.replace("/");
    return new Promise(() => {}); // the page is leaving
  }

  root.replaceChildren(
    h("div", { class: "topbar-inner" },
      h("a", { class: "brand", href: area === "admin" ? "/admin" : "/" },
        h("img", { src: "/favicon.svg", alt: "", width: 20, height: 20 }), "ExpenseTracker",
        area === "admin" ? h("span", { class: "brand-area" }, "Admin") : null),
      h("nav", { class: "nav", "aria-label": "Pages" },
        AREAS[area].map(({ id, href, label }) =>
          h("a", { href, "aria-current": id === page ? "page" : null }, label))),
      h("button", { type: "button", class: "btn btn-icon btn-bare", "data-theme-toggle": "", "aria-label": "Switch theme" },
        h("span", { class: "icon-sun" }, icon("sun")), h("span", { class: "icon-moon" }, icon("moon"))),
      action,
      accountMenu(user, area)
    )
  );
  return user;
}
