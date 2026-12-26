/**
 * shell.js
 * The bar at the top of every signed-in page: pages, theme and account menu.
 * On phones the pages move to a bar at the bottom. User pages and admin pages
 * are two areas, each with its own links.
 */

const AREAS = {
  user: [
    { id: "home", href: "/", label: "Home", icon: "house" },
    { id: "trends", href: "/trends", label: "Trends", icon: "bars" },
    { id: "account", href: "/account", label: "Account", icon: "user" },
  ],
  admin: [
    { id: "overview", href: "/admin", label: "Overview", icon: "grid" },
    { id: "users", href: "/admin/users", label: "Users", icon: "users" },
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
      : area === "admin" ? menuLink("/", "My expenses", "house") : menuLink("/admin", "Admin pages", "shield"),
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
 * their own; the API refuses them as well.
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
      h("a", { class: "brand", href: area === "admin" ? "/admin" : "/", "aria-label": "ExpenseTracker" },
        logo(), area === "admin" ? h("span", { class: "brand-area" }, "Admin") : null),
      h("div", { class: "dock" },
        h("nav", { class: "nav", "aria-label": "Pages" },
          AREAS[area].map((link) =>
            h("a", { href: link.href, "aria-current": link.id === page ? "page" : null }, icon(link.icon), h("span", {}, link.label)))),
        action),
      h("button", { type: "button", class: "btn btn-icon", "data-theme-toggle": "", "aria-label": "Switch theme" },
        h("span", { class: "icon-sun" }, icon("sun")), h("span", { class: "icon-moon" }, icon("moon"))),
      accountMenu(user, area)
    )
  );
  return user;
}
