import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { useReducedMotion } from "./use-reduced-motion";

/** The one curve that everything in the app moves on. */
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

export function animateTo(value, toValue, duration = 360, extra = {}) {
  return Animated.timing(value, { toValue, duration, easing: EASE, useNativeDriver: true, ...extra });
}

/** An Animated.Value that glides to every new `target`, the first time from `start`. */
export function useGlide(target, duration = 360, start = target) {
  const value = useRef(new Animated.Value(start)).current;
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (reducedMotion) value.setValue(target);
    else animateTo(value, target, duration).start();
  }, [value, target, duration, reducedMotion]);
  return value;
}

function useTween(target, duration = 600) {
  const [shown, setShown] = useState(target);
  const latest = useRef(target);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const from = latest.current;
    if (from === target) return undefined;
    let frame;
    const start = Date.now();
    const step = () => {
      const share = reducedMotion ? 1 : Math.min((Date.now() - start) / duration, 1);
      latest.current = share === 1 ? target : Math.round(from + (target - from) * EASE(share));
      setShown(latest.current);
      if (share < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reducedMotion]);
  return shown;
}

/** Counts from the last figure to the new one, and draws each step with `children`. */
export function Count({ value, duration, children }) {
  return children(useTween(value, duration));
}
