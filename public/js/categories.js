/**
 * categories.js
 * The icon and colour of each category. The website and the mobile app both
 * use it. The colour always stands beside the name, never in place of it.
 */
(function (root) {
  const LOOKS = {
    food: ["utensils", "#30e48d"],
    transport: ["car", "#61a4f4"],
    utilities: ["zap", "#ffc247"],
    entertainment: ["clapperboard", "#b69cff"],
    health: ["heart-pulse", "#ff8a7a"],
    shopping: ["shopping-bag", "#ff9bd2"],
    rent: ["house", "#43d3d9"],
    other: ["tag", "#a9aba6"],
    // Not suggested to anyone, but common enough to recognise.
    groceries: ["shopping-bag", "#30e48d"],
    coffee: ["coffee", "#ffc247"],
    education: ["graduation-cap", "#61a4f4"],
    travel: ["plane", "#43d3d9"],
    gifts: ["gift", "#ff9bd2"],
    fitness: ["dumbbell", "#ff8a7a"],
  };
  const COLORS = ["#30e48d", "#61a4f4", "#ffc247", "#b69cff", "#ff8a7a", "#ff9bd2", "#43d3d9"];

  function categoryLook(name) {
    const key = String(name).trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(LOOKS, key)) return { icon: LOOKS[key][0], color: LOOKS[key][1] };
    // Any other name keeps the colour its letters add up to.
    let sum = 0;
    for (const letter of key) sum += letter.codePointAt(0);
    return { icon: "tag", color: COLORS[sum % COLORS.length] };
  }

  if (typeof module === "object" && module.exports) module.exports = { categoryLook };
  else root.categoryLook = categoryLook;
})(typeof window === "undefined" ? globalThis : window);
