import { memo } from "react";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { formatMoney } from "../lib/format";
import { Count } from "../lib/motion";
import { categoryLook } from "../lib/rules";
import { INK, LIME, useTheme } from "../lib/theme";
import { Dot, IconButton, Text } from "./ui";

const CENTRE_X = 120;
const CENTRE_Y = 122;
const OUTER = 108;
const INNER = 68;
const GAP = 0.075;
const LEAST = 0.05; // a slice too thin to see still gets a sliver

/** A slice of the half ring, between two angles measured from the left end. */
function slicePath(from, to, grown) {
  const outer = OUTER + (grown ? 6 : 0);
  const inner = INNER + (grown ? 3 : 0);
  const point = (radius, angle) => `${(CENTRE_X - radius * Math.cos(angle)).toFixed(2)} ${(CENTRE_Y - radius * Math.sin(angle)).toFixed(2)}`;
  return `M${point(outer, from)}A${outer} ${outer} 0 0 1 ${point(outer, to)}L${point(inner, to)}A${inner} ${inner} 0 0 0 ${point(inner, from)}Z`;
}

/**
 * Categories as a half ring. totals: [{ name, value }], highest first. Only the
 * chosen one is coloured. The switch below it turns through them, and its name
 * limits the list of expenses to that category.
 */
export const Gauge = memo(function Gauge({ width, totals, selected, isFiltered, onSelect, onFilter }) {
  const { colors, name: themeName } = useTheme();
  const size = Math.min(width, 320);
  const total = totals.reduce((sum, item) => sum + item.value, 0);
  const current = totals.find(({ name }) => name === selected) || totals[0];

  const sizes = totals.map(({ value }) => Math.max(value / total, LEAST));
  const scale = (Math.PI - GAP * (totals.length - 1)) / sizes.reduce((sum, size) => sum + size, 0);
  let angle = 0;
  const slices = totals.map(({ name }, index) => {
    const from = angle;
    angle += sizes[index] * scale + GAP;
    return { name, from, to: angle - GAP };
  });

  const move = (by) => onSelect(totals[(totals.indexOf(current) + by + totals.length) % totals.length].name);
  return (
    <View style={{ gap: 16 }}>
      <View style={{ alignSelf: "center" }}>
        <Svg width={size} height={(size * 128) / 240} viewBox="0 0 240 128" aria-hidden>
          {(slices.length ? slices : [{ name: null, from: 0, to: Math.PI }]).map(({ name, from, to }) => {
            const isOn = Boolean(name) && name === current.name;
            const color = isOn ? categoryLook(name).color : colors.slice;
            return (
              <Path
                key={name || "none"} d={slicePath(from, to, isOn)} fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round"
                onPress={name ? () => onSelect(name) : undefined}
              />
            );
          })}
        </Svg>
        <View pointerEvents="none" style={{ position: "absolute", right: 0, bottom: 0, left: 0, alignItems: "center" }}>
          <Text size={13} tone="text2">{current ? `${Math.max(Math.round((current.value / total) * 100), 1)}% of spending` : "Nothing to compare yet"}</Text>
          {current ? <Count value={current.value} duration={400}>{(shown) => <Text size={24}>{formatMoney(shown)}</Text>}</Count> : null}
        </View>
      </View>
      {current ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 6, borderRadius: 28, backgroundColor: themeName === "dark" ? colors.raised : INK }}>
          <IconButton name="left" label="Previous category" color="#ffffff" disabled={totals.length < 2} onPress={() => move(-1)} style={{ backgroundColor: themeName === "dark" ? "#414448" : "#2f3134" }} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isFiltered }}
            accessibilityLabel={`${current.name}, ${isFiltered ? "show every category in the list" : "show only this in the list"}`}
            onPress={() => onFilter(isFiltered ? null : current.name)}
            style={({ pressed }) => ({
              flex: 1, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 12, borderRadius: 22,
              backgroundColor: isFiltered ? LIME : pressed ? "#414448" : "transparent",
            })}
          >
            <Dot color={isFiltered ? INK : categoryLook(current.name).color} />
            <Text numberOfLines={1} style={{ flexShrink: 1, color: isFiltered ? INK : "#ffffff" }}>{current.name}</Text>
          </Pressable>
          <IconButton name="right" label="Next category" kind="go" disabled={totals.length < 2} onPress={() => move(1)} />
        </View>
      ) : null}
    </View>
  );
});
