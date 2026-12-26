import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Keyboard, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBook } from "../lib/book";
import { useGlide } from "../lib/motion";
import { INK, LIME, useTheme } from "../lib/theme";
import { Icon } from "./Icon";

const STEP = 56; // a button and the gap to the next one

function useKeyboardShown() {
  const [isShown, setShown] = useState(false);
  useEffect(() => {
    const listeners = [Keyboard.addListener("keyboardDidShow", () => setShown(true)), Keyboard.addListener("keyboardDidHide", () => setShown(false))];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return isShown;
}

/** The pages and the add button, floating within reach of a thumb. */
export function Dock({ state, descriptors, emitter, navigateToTab }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { expenses } = useBook();
  const isTyping = useKeyboardShown();
  const translateX = useGlide(state.index * STEP, 360);
  if (isTyping) return null;

  function open(route, isOn) {
    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (!isOn && !event.defaultPrevented) navigateToTab(route.key);
  }

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", right: 0, bottom: insets.bottom + 16, left: 0, flexDirection: "row", justifyContent: "center", gap: 8 }}
    >
      <View accessibilityRole="tablist" style={{ flexDirection: "row", gap: STEP - 52, padding: 6, borderRadius: 32, backgroundColor: colors.dock, boxShadow: colors.shadow }}>
        <Animated.View style={{ position: "absolute", top: 6, left: 6, width: 52, height: 52, borderRadius: 26, backgroundColor: LIME, transform: [{ translateX }] }} />
        {state.routes.map((route, index) => {
          const { title, icon } = descriptors[route.key].options;
          const isOn = index === state.index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected: isOn }}
              onPress={() => open(route, isOn)}
              style={({ pressed }) => ({ width: 52, height: 52, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.88 : 1 }] })}
            >
              <Icon name={icon} size={22} color={isOn ? INK : colors.dockText} />
            </Pressable>
          );
        })}
      </View>
      {expenses ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add expense"
          onPress={() => router.push("/entry")}
          style={({ pressed }) => ({
            width: 64, height: 64, alignItems: "center", justifyContent: "center", borderRadius: 32, backgroundColor: LIME,
            boxShadow: colors.shadow, transform: [{ scale: pressed ? 0.9 : 1 }, { rotate: pressed ? "90deg" : "0deg" }],
          })}
        >
          <Icon name="plus" size={26} color={INK} />
        </Pressable>
      ) : null}
    </View>
  );
}
