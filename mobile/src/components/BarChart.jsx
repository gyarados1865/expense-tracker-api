import { memo, useEffect, useRef } from "react";
import { Animated, Pressable, View } from "react-native";
import { niceStep } from "../lib/figures";
import { formatNumber } from "../lib/format";
import { animateTo } from "../lib/motion";
import { useTheme } from "../lib/theme";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { Stripes } from "./Stripes";
import { Text } from "./ui";

const HEIGHT = 176;
const AXIS_WIDTH = 40;
const VALUE_SPACE = 22; // for the figure above the highest bar

function axisLabel(value, max) {
  if (max < 10000 || value === 0) return formatNumber(value);
  return value >= 1000000 ? `${formatNumber(value / 1000000)}M` : `${formatNumber(value / 1000)}K`;
}

/**
 * bars: [{ key, tick, label, value, part }]
 * The selected bar is solid, or the highest one when none is selected, and the
 * rest are striped. With `highlight` on, each bar's `part` is solid instead.
 */
export const BarChart = memo(function BarChart({ bars, selected, highlight, emptyText, onSelect }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const grow = useRef(new Animated.Value(1)).current;
  const shape = bars.map((bar) => `${bar.key}:${bar.value}`).join();

  useEffect(() => {
    if (reducedMotion) return;
    grow.setValue(0);
    animateTo(grow, 1, 560).start();
  }, [shape, reducedMotion, grow]);

  const highest = Math.max(0, ...bars.map((bar) => bar.value));
  if (!highest) {
    return (
      <View style={{ height: HEIGHT + VALUE_SPACE + 24, alignItems: "center", justifyContent: "center" }}>
        <Text tone="text3">{emptyText}</Text>
      </View>
    );
  }

  const step = niceStep(highest / 4);
  const max = Math.ceil(highest / step) * step;
  const lines = Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step);
  const lead = bars.find((bar) => bar.key === selected && bar.value) || bars.find((bar) => bar.value === highest);
  const radius = bars.length > 12 ? 4 : 8;
  // A figure that may lie over a taller bar gets a ground of its own.
  const label = lead.value === highest ? null : { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: colors.solid };

  return (
    <View style={{ height: HEIGHT + VALUE_SPACE + 24, paddingTop: VALUE_SPACE }}>
      {lines.map((value) => (
        <View
          key={value}
          style={{ position: "absolute", top: VALUE_SPACE + HEIGHT - (value / max) * HEIGHT - 8, left: 0, right: 0, height: 16, flexDirection: "row", alignItems: "center" }}
        >
          <Text size={12} tone="text3" style={{ width: AXIS_WIDTH, paddingRight: 8, textAlign: "right", lineHeight: 16 }}>{axisLabel(value, max)}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: value ? colors.line : colors.lineStrong }} />
        </View>
      ))}
      <View style={{ height: HEIGHT, marginLeft: AXIS_WIDTH, flexDirection: "row" }}>
        {bars.map((bar, index) => {
          const barHeight = Math.max((bar.value / max) * HEIGHT, 4);
          const isLead = !highlight && bar === lead;
          const isNearStart = bars.length > 12 && index < 3;
          const isNearEnd = bars.length > 12 && index > bars.length - 4;
          return (
            <View key={bar.key} style={{ flex: 1, zIndex: isLead ? 1 : 0 }}>
              <Pressable
                accessible={Boolean(bar.value)}
                accessibilityRole="button"
                accessibilityLabel={bar.label}
                accessibilityState={{ selected: bar.key === selected }}
                disabled={!bar.value}
                onPress={() => onSelect(bar.key)}
                style={({ pressed }) => ({ height: HEIGHT, alignItems: "center", justifyContent: "flex-end", opacity: pressed ? 0.6 : 1 })}
              >
                {bar.value ? (
                  <Animated.View
                    style={{
                      width: "80%", maxWidth: 48, height: barHeight, justifyContent: "flex-end", overflow: "hidden",
                      borderTopLeftRadius: radius, borderTopRightRadius: radius,
                      backgroundColor: isLead ? colors.lead : colors.stripeBack,
                      transformOrigin: "bottom", transform: [{ scaleY: grow }],
                    }}
                  >
                    {isLead ? null : <Stripes back="transparent" />}
                    {highlight && bar.part ? (
                      <View style={{ height: Math.max((bar.part / bar.value) * barHeight, 4), borderTopLeftRadius: radius, borderTopRightRadius: radius, backgroundColor: colors.lead }} />
                    ) : null}
                  </Animated.View>
                ) : null}
              </Pressable>
              {isLead ? (
                // Wider than its bar, so that the figure isn't cut off.
                <View
                  pointerEvents="none"
                  style={{ position: "absolute", bottom: barHeight + 4, left: isNearStart ? 0 : -60, right: isNearEnd ? 0 : -60, alignItems: isNearStart ? "flex-start" : isNearEnd ? "flex-end" : "center" }}
                >
                  <View style={label}><Text size={13} medium numberOfLines={1} tone={label ? "onSolid" : "text"} style={{ lineHeight: 16 }}>{formatNumber(bar.value)}</Text></View>
                </View>
              ) : null}
              {bar.tick ? (
                <View style={{ position: "absolute", top: HEIGHT + 6, left: -16, right: -16, alignItems: "center" }}>
                  <Text size={12} tone="text3" numberOfLines={1}>{bar.tick}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
});
