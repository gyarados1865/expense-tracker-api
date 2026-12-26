import { useMemo, useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import { INK, LIME, useTheme } from "../lib/theme";
import { Stripes } from "./Stripes";

const THUMB = 32;

/** A budget bar that is dragged to its size. */
export function Slider({ label, value, max, step, valueText, onChange }) {
  const { colors, name: themeName } = useTheme();
  const [width, setWidth] = useState(0);
  const latest = useRef({});
  latest.current = { width, max, step, onChange };

  const pan = useMemo(() => {
    let start = 0;
    const set = (x) => {
      const now = latest.current;
      const share = Math.min(Math.max((x - THUMB / 2) / (now.width - THUMB), 0), 1);
      now.onChange(Math.max(Math.round((share * now.max) / now.step) * now.step, now.step));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: ({ nativeEvent }) => { start = nativeEvent.locationX; set(start); },
      onPanResponderMove: (_, { dx }) => set(start + dx),
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  const share = Math.min(Math.max((value || 0) / max, 0), 1);
  const left = share * (width - THUMB);
  return (
    <View
      {...pan.panHandlers}
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: Math.min(value || 0, max), text: valueText }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => onChange(Math.min(Math.max((value || 0) + (nativeEvent.actionName === "increment" ? step * 5 : -step * 5), step), max))}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={{ height: 52, borderRadius: 20, overflow: "hidden" }}
    >
      <Stripes />
      {width ? (
        <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: left + THUMB, borderRadius: 20, backgroundColor: colors.lead }}>
          <View style={{ position: "absolute", top: 8, right: 8, bottom: 8, width: THUMB - 16, borderRadius: 8, backgroundColor: themeName === "dark" ? INK : LIME }} />
        </View>
      ) : null}
    </View>
  );
}
