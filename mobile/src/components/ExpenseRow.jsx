import { useEffect, useMemo, useRef } from "react";
import { Animated, PanResponder, Pressable, View } from "react-native";
import { formatMoney, formatNumber } from "../lib/format";
import { animateTo } from "../lib/motion";
import { categoryLook } from "../lib/rules";
import { RADIUS, useTheme } from "../lib/theme";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { Icon } from "./Icon";
import { Round, Text } from "./ui";

const OPEN = 88; // the width of the delete button

let closeOpenRow = null; // only one row stands open at a time

/** One expense. A tap edits it, and a swipe to the left uncovers the delete button. */
export function ExpenseRow({ expense, isFirst, isLast, isChanged, onEdit, onDelete }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const slide = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const place = useRef(0); // where the row rests: 0 or -OPEN

  const row = useMemo(() => {
    const rest = (to) => {
      place.current = to;
      animateTo(slide, to, 280).start();
      if (to) closeOpenRow = close;
      else if (closeOpenRow === close) closeOpenRow = null;
    };
    function close() { rest(0); }
    const pan = PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderGrant: () => { if (closeOpenRow !== close) closeOpenRow?.(); },
      onPanResponderMove: (_, { dx }) => slide.setValue(Math.min(Math.max(place.current + dx, -OPEN - 24), 0)),
      onPanResponderRelease: (_, { dx }) => rest(place.current + dx < -OPEN / 2 ? -OPEN : 0),
      onPanResponderTerminate: close,
      onPanResponderTerminationRequest: () => false,
    });
    return { pan, close };
  }, [slide]);

  // A row that was just added or edited is lit up for a moment.
  useEffect(() => {
    if (!isChanged) return;
    glow.setValue(1);
    Animated.timing(glow, { toValue: 0, duration: reducedMotion ? 0 : 1200, delay: 1400, useNativeDriver: true }).start();
  }, [isChanged, expense, reducedMotion, glow]);

  const corner = { borderTopLeftRadius: isFirst ? RADIUS.card : 0, borderTopRightRadius: isFirst ? RADIUS.card : 0, borderBottomLeftRadius: isLast ? RADIUS.card : 0, borderBottomRightRadius: isLast ? RADIUS.card : 0 };
  return (
    <View {...row.pan.panHandlers} style={[{ overflow: "hidden", backgroundColor: colors.surface }, corner]}>
      {/* Screen readers offer the same as an action on the row. */}
      <Animated.View
        aria-hidden importantForAccessibility="no-hide-descendants"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: OPEN + 24, backgroundColor: colors.danger, opacity: slide.interpolate({ inputRange: [-4, 0], outputRange: [1, 0], extrapolate: "clamp" }) }}
      >
        <Pressable onPress={() => { row.close(); onDelete(expense); }} style={{ flex: 1, paddingLeft: 24, alignItems: "center", justifyContent: "center" }}>
          <Text size={14} medium style={{ color: "#ffffff" }}>Delete</Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ backgroundColor: colors.surface, transform: [{ translateX: slide }] }}>
        <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.wash, opacity: glow }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${expense.title}, ${formatMoney(expense.amount)}, ${expense.category}, ${expense.paymentMethod}`}
          accessibilityHint="Opens the entry to edit it"
          accessibilityActions={[{ name: "delete", label: "Delete" }]}
          onAccessibilityAction={() => onDelete(expense)}
          onPress={() => (place.current ? row.close() : onEdit(expense))}
          style={({ pressed }) => ({
            flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingHorizontal: 16, paddingVertical: 12,
            borderTopWidth: isFirst ? 0 : 1, borderTopColor: colors.line, backgroundColor: pressed ? colors.raised : "transparent",
          })}
        >
          <Round><Icon name={categoryLook(expense.category).icon} /></Round>
          <View style={{ flex: 1 }}>
            <Text medium>{expense.title}</Text>
            <Text size={14} tone="text2">{expense.category} · {expense.paymentMethod}</Text>
          </View>
          <Text light size={21}>{formatNumber(expense.amount)}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
