import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { formatNumber } from "../lib/format";
import { useTheme } from "../lib/theme";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { Text } from "./ui";

const HEIGHT = 160;
const AXIS_WIDTH = 40;

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, so the axis reads cleanly. */
function niceStep(rough) {
  const power = 10 ** Math.floor(Math.log10(rough));
  return Math.max([1, 2, 2.5, 5, 10].find((multiple) => multiple * power >= rough) * power, 1);
}

function axisLabel(value, max) {
  if (max < 10000 || value === 0) return formatNumber(value);
  return value >= 1000000 ? `${formatNumber(value / 1000000)}M` : `${formatNumber(value / 1000)}K`;
}

/**
 * bars: [{ key, tick, label, value, part }]
 * The selected bar takes the accent, or the highest one when none is selected.
 * With `highlight` on, the accent marks each bar's `part` instead.
 */
export function BarChart({ bars, selected, highlight, emptyText, onSelect }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const grow = useRef(new Animated.Value(1)).current;
  const shape = bars.map((bar) => `${bar.key}:${bar.value}`).join();

  useEffect(() => {
    if (reducedMotion) return;
    grow.setValue(0);
    Animated.timing(grow, { toValue: 1, duration: 460, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
  }, [shape, reducedMotion, grow]);

  const highest = Math.max(0, ...bars.map((bar) => bar.value));
  if (!highest) {
    return (
      <View style={{ height: HEIGHT + 24, alignItems: "center", justifyContent: "center" }}>
        <Text tone="text3">{emptyText}</Text>
      </View>
    );
  }

  const step = niceStep(highest / 4);
  const max = Math.ceil(highest / step) * step;
  const lines = Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step);
  const lead = bars.find((bar) => bar.key === selected && bar.value) || bars.find((bar) => bar.value === highest);

  return (
    <View style={{ height: HEIGHT + 24, marginTop: 20 }}>
      {lines.map((value) => (
        <View
          key={value}
          style={{ position: "absolute", top: HEIGHT - (value / max) * HEIGHT - 8, left: 0, right: 0, height: 16, flexDirection: "row", alignItems: "center" }}
        >
          <Text size={12} tone="text3" style={{ width: AXIS_WIDTH, paddingRight: 8, textAlign: "right", lineHeight: 16 }}>{axisLabel(value, max)}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: value ? colors.line : colors.lineStrong }} />
        </View>
      ))}
      <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: AXIS_WIDTH, flexDirection: "row" }}>
        {bars.map((bar) => {
          const barHeight = Math.max((bar.value / max) * HEIGHT, 2);
          return (
            <View key={bar.key} style={{ flex: 1 }}>
              <Pressable
                accessible={Boolean(bar.value)}
                accessibilityRole="button"
                accessibilityLabel={bar.label}
                accessibilityState={{ selected: bar.key === selected }}
                disabled={!bar.value}
                onPress={() => onSelect(bar.key)}
                style={{ height: HEIGHT, alignItems: "center", justifyContent: "flex-end", borderRadius: 4, backgroundColor: bar.key === selected ? colors.raised : "transparent" }}
              >
                {bar.value ? (
                  <Animated.View
                    style={{
                      width: "64%", maxWidth: 24, height: barHeight, justifyContent: "flex-end", overflow: "hidden",
                      borderTopLeftRadius: 3, borderTopRightRadius: 3,
                      backgroundColor: !highlight && bar === lead ? colors.accent : colors.bar,
                      transformOrigin: "bottom", transform: [{ scaleY: grow }],
                    }}
                  >
                    {highlight && bar.part ? (
                      <View
                        style={{
                          height: Math.max((bar.part / bar.value) * barHeight, 4), backgroundColor: colors.accent,
                          borderTopWidth: bar.part < bar.value ? 2 : 0, borderTopColor: colors.surface,
                        }}
                      />
                    ) : null}
                  </Animated.View>
                ) : null}
              </Pressable>
              {bar.tick ? (
                // Wider than its bar, so that the text isn't cut off.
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
}
