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
    if (!event.target.closest("[data-theme-toggle]")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    saveTheme(next);
    if (document.startViewTransition) document.startViewTransition(() => apply(next));
    else apply(next);
  });
})();
