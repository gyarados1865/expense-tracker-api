import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

// Asked for once as the app starts, so that the first screen already knows.
let isReduced = false;
AccessibilityInfo.isReduceMotionEnabled().then((value) => { isReduced = value; }).catch(() => {});

export function useReducedMotion() {
  const [reduced, setReduced] = useState(isReduced);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => listener?.remove();
  }, []);
  return reduced;
}
