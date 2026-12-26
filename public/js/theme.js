/**
 * theme.js
 * Light and dark themes. Follows the system until someone uses the switch,
 * then remembers their choice. Loaded in <head> so the page never flashes.
 */
(() => {
  const STORAGE_KEY = "theme";
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  // Storage throws when the browser blocks it; the switch still works then.
  function savedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* nothing to do: the choice lasts until the page is closed */
    }
  }

  function labelToggles() {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-label", `Switch to ${next} theme`);
    });
  }

  function apply(theme) {
    root.dataset.theme = theme;
    labelToggles();
  }

  apply(savedTheme() || (systemDark.matches ? "dark" : "light"));

  systemDark.addEventListener("change", (event) => {
    if (!savedTheme()) apply(event.matches ? "dark" : "light");
  });

  document.addEventListener("DOMContentLoaded", labelToggles);
  document.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-theme-toggle]");
    if (!toggle) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    saveTheme(next);
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply(next);

    // The new theme opens as a circle around the switch.
    const box = toggle.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.classList.add("is-switching");
    const change = document.startViewTransition(() => apply(next));
    change.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }
    )).catch(() => {}); // the page was hidden, so there was nothing to animate
    change.finished.finally(() => root.classList.remove("is-switching"));
  });
})();
