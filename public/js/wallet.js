/**
 * wallet.js
 * The 3D wallet. It is one picture of 21 views, and showing them in turn makes
 * the wallet follow the pointer, or a finger that drags it.
 */
const WALLET = { views: 21, columns: 7, rows: 3, start: 6 };

function createWallet(root) {
  const turn = h("div", { class: "wallet-turn" });
  const coin = h("div", { class: "wallet-coin" });
  root.append(coin, turn);

  let shown = WALLET.start;
  let target = WALLET.start;
  let frame = 0;

  function draw() {
    const view = Math.round(shown);
    const column = view % WALLET.columns;
    const row = Math.floor(view / WALLET.columns);
    turn.style.backgroundPosition = `${(column / (WALLET.columns - 1)) * 100}% ${(row / (WALLET.rows - 1)) * 100}%`;
  }

  // Runs only while the wallet still has some way to turn.
  function step() {
    shown += (target - shown) * 0.16;
    if (Math.abs(target - shown) < 0.05) shown = target;
    draw();
    frame = shown === target ? 0 : requestAnimationFrame(step);
  }

  function turnTo(view) {
    target = Math.min(Math.max(view, 0), WALLET.views - 1);
    if (!canAnimate()) {
      shown = target;
      draw();
    } else if (!frame) {
      frame = requestAnimationFrame(step);
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !canAnimate()) return;
    const box = root.getBoundingClientRect();
    if (box.bottom < 0) return;
    const offset = (event.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2);
    turnTo((WALLET.views - 1) / 2 + offset * WALLET.views * 0.7);
  }, { passive: true });

  let drag = null;
  root.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") return;
    drag = { x: event.clientX, view: target };
    root.setPointerCapture(event.pointerId);
  });
  root.addEventListener("pointermove", (event) => {
    if (drag) turnTo(drag.view + (event.clientX - drag.x) / 9);
  });
  for (const type of ["pointerup", "pointercancel"]) root.addEventListener(type, () => { drag = null; });

  draw();

  return {
    /** Drops a coin into the wallet. Resolves when it is in. */
    async drop() {
      if (!canAnimate()) return;
      coin.animate({ backgroundPositionX: ["0%", "109.09%"] }, { duration: 420, iterations: 2, easing: "steps(12)" });
      await coin.animate([
        { transform: "translateY(-150%)", opacity: 0, easing: "cubic-bezier(0.3, 0, 0.6, 1)" },
        { transform: "translateY(-110%)", opacity: 1, offset: 0.25, easing: "cubic-bezier(0.55, 0, 0.9, 0.5)" },
        { transform: "translateY(60%)", opacity: 1 },
      ], { duration: 760 }).finished.catch(() => {});
      turn.animate([
        { transform: "none" }, { transform: "translateY(3%) scale(1.03, 0.96)", offset: 0.35 }, { transform: "none" },
      ], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    },
  };
}
