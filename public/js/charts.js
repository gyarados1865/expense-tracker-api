/**
 * charts.js
 * The bar chart and the ranked list. Both only draw what they are given and
 * report clicks back; the page scripts own the data.
 */

const SHOWN_CATEGORIES = 6;

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, so the axis reads cleanly. */
function niceStep(rough) {
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((multiple) => multiple * power >= rough) * power;
  return Math.max(step, 1);
}

function axisLabel(value, max) {
  if (max < 10000 || value === 0) return value.toLocaleString("en-PK");
  if (value >= 1000000) return `${(value / 1000000).toLocaleString("en-PK")}M`;
  return `${(value / 1000).toLocaleString("en-PK")}K`;
}

/** What the tooltip and screen readers say about a bar: the figure, then the rest. */
function describeMoney(bar, highlight) {
  if (highlight) return [`${formatMoney(bar.part)} on ${highlight}`, `${bar.name}, of ${formatMoney(bar.value)}`];
  return [formatMoney(bar.value), `${bar.name}, ${countEntries(bar.count)}`];
}

function placeTooltip(root, slot, tip) {
  root.querySelector(".chart-tip")?.remove();
  root.append(tip);
  const rootBox = root.getBoundingClientRect();
  const slotBox = slot.getBoundingClientRect();
  const barTop = slot.querySelector("i").getBoundingClientRect().top - rootBox.top;
  const centre = slotBox.left + slotBox.width / 2 - rootBox.left;
  const left = Math.min(Math.max(centre - tip.offsetWidth / 2, 0), rootBox.width - tip.offsetWidth);
  tip.style.left = `${left}px`;
  tip.style.top = `${barTop - tip.offsetHeight - 8}px`;
}

/**
 * bars: [{ key, tick, name, value, count, part }]
 * The selected bar takes the accent, or the highest one when none is selected.
 * With `highlight` set, the accent marks each bar's `part` instead.
 * Without onSelect the bars only show their figures.
 */
function renderBarChart(root, { bars, selected, highlight, emptyText, onSelect, describe = describeMoney, format = formatNumber }) {
  const highest = Math.max(0, ...bars.map((bar) => bar.value));
  if (!highest) {
    root.replaceChildren(h("p", { class: "chart-empty" }, emptyText));
    root.dataset.shape = "";
    return;
  }

  const step = niceStep(highest / 4);
  const max = Math.ceil(highest / step) * step;
  const highestPart = highlight ? Math.max(...bars.map((bar) => bar.part)) : 0;
  const lead = highlight
    ? bars.find((bar) => bar.part === highestPart)
    : bars.find((bar) => bar.key === selected && bar.value) || bars.find((bar) => bar.value === highest);
  const leadKey = lead.key;
  const focusedKey = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;

  const lines = [];
  for (let value = 0; value <= max; value += step) {
    lines.push(h("div", { class: "chart-line", style: `bottom:${(value / max) * 100}%`, "aria-hidden": "true" },
      h("span", {}, axisLabel(value, max))));
  }

  const slots = bars.map((bar, index) => {
    const height = `${(bar.value / max) * 100}%`;
    const isLead = bar.key === leadKey;
    const [figure, rest] = describe(bar, highlight);
    // Between many narrow bars, a centred label at either end would leave the plot.
    const edge = bars.length <= 12 ? "" : index < 2 ? " at-start" : index > bars.length - 3 ? " at-end" : "";
    const slot = h("div", { class: `chart-slot${edge}`, style: `--h:${height};--i:${index}` },
      bar.value
        ? h(onSelect ? "button" : "span", {
            type: onSelect ? "button" : null,
            role: onSelect ? null : "img",
            class: isLead && !highlight ? "chart-bar is-lead" : "chart-bar",
            "data-key": bar.key,
            "aria-label": `${figure}, ${rest}`,
            "aria-pressed": selected ? String(bar.key === selected) : null,
            tabindex: isLead ? 0 : -1,
            onclick: onSelect ? () => onSelect(bar.key) : null,
          }, h("i", { style: `height:${height}` },
            highlight && bar.part ? h("b", { style: `height:${(bar.part / bar.value) * 100}%` }) : null))
        : null,
      isLead && bar.value && !highlight ? h("span", { class: "chart-value", "aria-hidden": "true" }, format(bar.value)) : null,
      bar.tick ? h("span", { class: "chart-tick", "aria-hidden": "true" }, bar.tick) : null
    );
    const target = slot.querySelector(".chart-bar");
    if (target) {
      const showTip = () => {
        placeTooltip(root, slot, h("div", { class: "chart-tip", "aria-hidden": "true" }, h("b", {}, figure), rest));
        slot.parentElement.classList.add("has-tip");
      };
      const hideTip = () => {
        root.querySelector(".chart-tip")?.remove();
        slot.parentElement.classList.remove("has-tip");
      };
      target.addEventListener("pointerenter", showTip);
      target.addEventListener("focus", showTip);
      target.addEventListener("pointerleave", hideTip);
      target.addEventListener("blur", hideTip);
    }
    return slot;
  });

  const plot = h("div", { class: "chart-plot" }, lines, slots);
  // One Tab stop for the chart; the arrow keys move between bars.
  plot.addEventListener("keydown", (event) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const targets = [...plot.querySelectorAll(".chart-bar")];
    const next = targets[targets.indexOf(document.activeElement) + direction];
    if (!next) return;
    targets.forEach((item) => item.setAttribute("tabindex", item === next ? 0 : -1));
    next.focus();
  });

  // Bars grow when the data changes, not when one of them is only selected.
  const shape = bars.map((bar) => `${bar.key}:${bar.value}`).join();
  root.classList.toggle("is-entering", shape !== root.dataset.shape);
  root.dataset.shape = shape;
  root.replaceChildren(plot, h("div", { class: "chart-foot" }));
  if (focusedKey) root.querySelector(`[data-key="${CSS.escape(focusedKey)}"]`)?.focus();
}

function categoryContent({ name, value, note }, highest) {
  return [
    h("span", { class: "truncate" }, name, note ? h("span", { class: "category-note" }, note) : null),
    h("span", { class: "category-value" }, formatNumber(value)),
    h("span", { class: "category-track" }, h("i", { style: `width:${(value / highest) * 100}%` })),
  ];
}

/** totals: [{ name, value, note }], highest first */
function renderCategories(root, { totals, selected, onSelect }) {
  if (!totals.length) {
    root.replaceChildren(h("li", { class: "chart-empty" }, "Nothing to compare yet"));
    return;
  }

  const highest = totals[0].value;
  const hadFocus = root.contains(document.activeElement) ? document.activeElement.dataset.name : null;
  // Folding a single category into "1 more" would save no space.
  const shownCount = totals.length === SHOWN_CATEGORIES + 1 ? totals.length : SHOWN_CATEGORIES;
  const shown = totals.slice(0, shownCount);
  const rest = totals.slice(shownCount);

  root.replaceChildren(
    ...shown.map((item) =>
      h("li", {}, h("button", {
        type: "button",
        class: "category",
        "data-name": item.name,
        "aria-pressed": String(item.name === selected),
        onclick: () => onSelect(item.name),
      }, categoryContent(item, highest)))
    ),
    ...(rest.length
      ? [h("li", {}, h("div", { class: "category is-rest" },
          h("span", {}, `${rest.length} more categories`),
          h("span", { class: "category-value" }, formatNumber(rest.reduce((sum, item) => sum + item.value, 0)))
        ))]
      : [])
  );
  if (hadFocus) root.querySelector(`[data-name="${CSS.escape(hadFocus)}"]`)?.focus();
}
