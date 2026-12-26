/**
 * khata.js
 * Draws the khata, the red cloth-bound account book, and moves its cover.
 */
const KHATA_DRAWING = `
<svg viewBox="0 0 280 184" aria-hidden="true">
  <defs>
    <linearGradient id="khataCloth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ab3a2a"/>
      <stop offset="1" stop-color="#8a2618"/>
    </linearGradient>
    <pattern id="khataWeave" width="3" height="3" patternUnits="userSpaceOnUse">
      <path d="M0 .5h3" stroke="#fff" stroke-opacity=".07"/>
      <path d="M.5 0v3" stroke="#000" stroke-opacity=".09"/>
    </pattern>
    <filter id="khataShadow" x="-20%" y="-200%" width="140%" height="500%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
  </defs>
  <ellipse cx="146" cy="166" rx="112" ry="7" fill="#1a1210" opacity=".28" filter="url(#khataShadow)"/>
  <g transform="rotate(-4 140 92)">
    <!-- back cover, then the page block showing past the front cover -->
    <rect x="24" y="34" width="236" height="130" rx="5" fill="#6d1c11"/>
    <rect x="26" y="30" width="230" height="129" rx="3" fill="#f3f0e8"/>
    <path d="M28 152.5h226M28 154.5h226M28 156.5h225" stroke="#c9c3b4" stroke-width=".8"/>
    <path d="M252.5 32v124M254.5 32v124" stroke="#d5cfc1" stroke-width=".8"/>
    <!-- the ruled page, seen while the cover is open -->
    <path d="M44 46h204M44 62h204M44 78h204M44 94h204M44 110h204M44 126h204M44 142h204" stroke="#d9d3c5" stroke-width="1"/>
    <path d="M72 32v124M206 32v124" stroke="#9b2d20" stroke-opacity=".4"/>
    <!-- front cover, hinged at the spine -->
    <g class="khata-cover">
    <rect x="20" y="20" width="230" height="130" rx="5" fill="url(#khataCloth)"/>
    <rect x="20" y="20" width="230" height="130" rx="5" fill="url(#khataWeave)"/>
    <path d="M25 20.75h220" stroke="#fff" stroke-opacity=".22"/>
    <rect x="20" y="20" width="24" height="130" rx="5" fill="#000" fill-opacity=".14"/>
    <path d="M44.5 20v130" stroke="#000" stroke-opacity=".22"/>
    <path d="M45.5 20v130" stroke="#fff" stroke-opacity=".12"/>
    <!-- running stitch in white thread -->
    <g fill="none" stroke="#f4e9d6" stroke-width="1.4" stroke-dasharray="5 3.4" stroke-linecap="round" opacity=".9">
      <rect x="52" y="27" width="191" height="116" rx="2"/>
      <rect x="57" y="32" width="181" height="106" rx="1"/>
    </g>
    <!-- paper label -->
    <rect x="85" y="55" width="128" height="62" rx="2" fill="#000" fill-opacity=".22"/>
    <rect x="84" y="53" width="128" height="62" rx="2" fill="#faf7f0"/>
    <rect x="88.5" y="57.5" width="119" height="53" rx="1" fill="none" stroke="#9b2d20" stroke-opacity=".45"/>
    <text class="khata-label" x="148" y="87" text-anchor="middle" font-size="16" font-weight="500" fill="#2b211c"></text>
    <path d="M118 97.5h60M118 100.5h60" stroke="#9b2d20" stroke-width="1"/>
    <!-- cord -->
    <g fill="none" stroke-linecap="round">
      <path d="M228 20v130" stroke="#4d120a" stroke-opacity=".45" stroke-width="5"/>
      <path d="M227 19v132" stroke="#eadfc8" stroke-width="3"/>
      <path d="M227 19v132" stroke="#b8a67f" stroke-width="3" stroke-dasharray="1 3.4"/>
      <path d="M227 84c-12-12-22-3-15 5 5 5 12 1 15-3 5 7 14 9 17 3 4-9-9-13-17-5" stroke="#4d120a" stroke-opacity=".35" stroke-width="4" transform="translate(1 1.5)"/>
      <path d="M227 84c-12-12-22-3-15 5 5 5 12 1 15-3 5 7 14 9 17 3 4-9-9-13-17-5" stroke="#eadfc8" stroke-width="2.6"/>
      <path d="M226 87c-3 12-9 16-8 27M228 87c4 11 2 18 8 25" stroke="#eadfc8" stroke-width="2.6"/>
    </g>
    <circle cx="227" cy="86" r="3.4" fill="#eadfc8"/>
    </g>
  </g>
</svg>`;

const KHATA_LABEL_WIDTH = 108; // inside the ruled border of the paper label

function createKhata(root, label = "") {
  root.innerHTML = KHATA_DRAWING; // a constant, so nothing from a user ends up here
  const cover = root.querySelector(".khata-cover");
  const text = root.querySelector(".khata-label");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canMove = () => !reducedMotion.matches && !document.hidden;
  const closed = "scaleX(1) skewY(0deg)";
  const opened = "scaleX(0.06) skewY(-10deg)";
  let timer;

  function write(value) {
    text.textContent = value;
    // Squeeze a long name to fit the label instead of running over its edge.
    text.removeAttribute("textLength");
    if (text.getComputedTextLength() > KHATA_LABEL_WIDTH) {
      text.setAttribute("textLength", KHATA_LABEL_WIDTH);
      text.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
  }
  write(label);

  return {
    /** Changes the label straight away. */
    write,

    /** Opens the book, changes the label behind the cover, and closes it. */
    turnTo(value) {
      if (text.textContent === value) return;
      clearTimeout(timer);
      if (!text.textContent || !canMove()) return write(value);
      cover.animate(
        [
          { transform: closed, easing: "cubic-bezier(0.55, 0, 0.8, 0.4)" },
          { transform: opened, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { transform: closed },
        ],
        { duration: 720 }
      );
      timer = setTimeout(() => write(value), 340);
    },

    /** Opens the book and leaves it open. Resolves when the cover is out of the way. */
    open() {
      if (!canMove()) return Promise.resolve();
      cover.animate([{ transform: closed }, { transform: opened }], {
        duration: 420, easing: "cubic-bezier(0.55, 0, 0.3, 1)", fill: "forwards",
      });
      return new Promise((resolve) => setTimeout(resolve, 420));
    },
  };
}
