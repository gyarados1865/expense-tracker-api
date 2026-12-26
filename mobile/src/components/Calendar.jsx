import { memo, useEffect, useRef } from "react";
import { Animated, Pressable, View } from "react-native";
import { datesOf } from "../lib/figures";
import { countEntries, dayTitle, formatMoney, parseIsoDate } from "../lib/format";
import { animateTo } from "../lib/motion";
import { INK, LIME, useTheme } from "../lib/theme";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { Text } from "./ui";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Day({ date, size, spent, isToday, isOn, onSelect }) {
  const { colors } = useTheme();
  const ink = isOn ? colors.onSolid : spent ? INK : colors.text2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spent ? `${dayTitle(date)}, ${formatMoney(spent.value)}, ${countEntries(spent.count)}` : `${dayTitle(date)}, nothing spent`}
      accessibilityState={{ selected: isOn }}
      onPress={() => onSelect(date)}
      style={({ pressed }) => ({
        width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: size / 2,
        borderWidth: isToday ? 2 : 0, borderColor: ink,
        backgroundColor: isOn ? colors.solid : spent ? LIME : colors.raised, transform: [{ scale: pressed ? 1.14 : isOn ? 1.06 : 1 }],
      })}
    >
      <Text size={14} medium={Boolean(spent) || isOn} style={{ color: ink }}>{Number(date.slice(8))}</Text>
    </Pressable>
  );
}

/** One month as round days, Monday first. The days with spending are lime. */
export const Calendar = memo(function Calendar({ width, monthKey, days, selected, today, onSelect }) {
  const reducedMotion = useReducedMotion();
  const slide = useRef(new Animated.Value(0)).current;
  const shownMonth = useRef(monthKey);

  // A new month comes in from the side it lies on.
  useEffect(() => {
    const before = shownMonth.current;
    shownMonth.current = monthKey;
    if (before === monthKey || reducedMotion) return;
    slide.setValue(before < monthKey ? 1 : -1);
    animateTo(slide, 0).start();
  }, [monthKey, reducedMotion, slide]);

  const size = Math.floor(Math.min(width / 7 - 4, 48));
  const dates = datesOf(monthKey);
  const blanks = (parseIsoDate(dates[0]).getDay() + 6) % 7;
  const cells = [...Array(blanks).fill(null), ...dates];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => Array.from({ length: 7 }, (_day, index) => cells[week * 7 + index] || null));

  return (
    <View style={{ gap: 12 }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row" }}>
        {WEEKDAYS.map((name) => <Text key={name} size={13} tone="text3" style={{ flex: 1, textAlign: "center" }}>{name}</Text>)}
      </View>
      <Animated.View
        style={{
          gap: 6, opacity: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
          transform: [{ translateX: slide.interpolate({ inputRange: [-1, 1], outputRange: [-32, 32] }) }],
        }}
      >
        {weeks.map((week, index) => (
          <View key={index} style={{ flexDirection: "row" }}>
            {week.map((date, column) => (
              <View key={date || column} style={{ flex: 1, alignItems: "center" }}>
                {date ? <Day date={date} size={size} spent={days.get(date)} isToday={date === today} isOn={date === selected} onSelect={onSelect} /> : null}
              </View>
            ))}
          </View>
        ))}
      </Animated.View>
    </View>
  );
});
