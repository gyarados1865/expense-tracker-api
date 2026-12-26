/**
 * ui.js
 * Small pieces the pages share: messages, dialogs, categories, counting figures.
 */

const byId = (id) => document.getElementById(id);

function button(label, onclick) {
  return h("button", { type: "button", class: "btn", onclick }, label);
}

/** picture is a file name in /images, or null. */
function emptyMessage(picture, title, text, ...buttons) {
  return [
    picture ? h("img", { class: "empty-picture", src: `/images/${picture}.webp`, alt: "" }) : null,
    h("p", { class: "empty-title" }, title),
    text ? h("p", { class: "note" }, text) : null,
    buttons.length ? h("div", { class: "empty-actions" }, buttons) : null,
  ].filter(Boolean);
}

function showToast(message, type = "done") {
  const toast = h("div", { class: `toast toast-${type}` }, icon(type === "error" ? "alert" : "check"), message);
  byId("toasts").append(toast);
  setTimeout(() => {
    toast.classList.add("is-leaving");
    setTimeout(() => toast.remove(), 200);
  }, type === "error" ? 6000 : 3200);
}

/** Closes a dialog from its [data-close] buttons and from a click on the backdrop. */
function wireDialogs() {
  document.querySelectorAll("dialog").forEach((dialog) => {
    // The backdrop reports the dialog itself as the target. Check where the press
    // began too, or selecting text and letting go outside would close the form.
    let pressedBackdrop = false;
    dialog.addEventListener("pointerdown", (event) => {
      pressedBackdrop = event.target === dialog;
    });
    dialog.addEventListener("click", (event) => {
      const onBackdrop = pressedBackdrop && event.target === dialog;
      if (onBackdrop || event.target.closest("[data-close]")) dialog.close();
    });
  });
}

/** "Food" with its coloured dot. */
function categoryName(name) {
  return [h("i", { class: "dot", style: `background:${categoryLook(name).color}`, "aria-hidden": "true" }), String(name)];
}

function categoryIcon(name) {
  const node = icon(categoryLook(name).icon);
  return h("span", { class: "round-icon", "aria-hidden": "true" }, node);
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const canAnimate = () => !reducedMotion.matches && !document.hidden;

/** Counts a figure from the value it shows now to the new one. */
function tweenFigure(node, target, format = formatMoney) {
  const from = Number(node.dataset.value || 0);
  node.style.setProperty("--chars", format(target).length); // a long figure is set smaller
  node.dataset.value = target;
  cancelAnimationFrame(Number(node.dataset.frame || 0));
  clearTimeout(Number(node.dataset.timer || 0));

  if (from === target || !canAnimate()) {
    node.textContent = format(target);
    return;
  }

  const duration = 500;
  const startedAt = performance.now();
  const step = (now) => {
    const progress = Math.min((now - startedAt) / duration, 1);
    const eased = 1 - (1 - progress) ** 4;
    node.textContent = progress < 1
      ? format(Math.round(from + (target - from) * eased))
      : format(target);
    if (progress < 1) node.dataset.frame = requestAnimationFrame(step);
  };
  node.dataset.frame = requestAnimationFrame(step);
  // Frames stop when the tab is hidden, so make sure the real figure lands.
  node.dataset.timer = setTimeout(() => {
    cancelAnimationFrame(Number(node.dataset.frame));
    node.textContent = format(target);
  }, duration + 100);
}
