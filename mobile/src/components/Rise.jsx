import { useEffect, useRef } from "react";
import { Animated } from "react-native";
import { animateTo } from "../lib/motion";
import { useReducedMotion } from "../lib/use-reduced-motion";

/** Brings its content up into place once, each `index` a little after the one before. */
export function Rise({ index = 0, from = 16, duration = 520, style, children }) {
  const reducedMotion = useReducedMotion();
  const shown = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reducedMotion) shown.setValue(1);
    else animateTo(shown, 1, duration, { delay: index * 60 }).start();
  }, [shown, reducedMotion, index, duration]);

  const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  return <Animated.View style={[{ opacity: shown, transform: [{ translateY }] }, style]}>{children}</Animated.View>;
}
