import { useEffect, useId, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { coverXml, PAGES_XML } from "../lib/khata-drawing";
import { useReducedMotion } from "../lib/use-reduced-motion";

const RATIO = 184 / 280;

/** The red account book. When the label changes it opens, turns to it, and closes. */
export function Khata({ label, width }) {
  const [shown, setShown] = useState(label);
  const id = useId().replace(/\W/g, "");
  const cover = useRef(new Animated.Value(1)).current;
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (label === shown) return;
    if (reducedMotion) {
      setShown(label);
      return;
    }
    Animated.timing(cover, { toValue: 0.06, duration: 300, easing: Easing.in(Easing.cubic), useNativeDriver: true })
      .start(() => {
        setShown(label);
        Animated.timing(cover, { toValue: 1, duration: 420, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
      });
    // Only a new label opens the book.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  const height = width * RATIO;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ width, height, transform: [{ rotate: "-4deg" }] }}>
      <SvgXml xml={PAGES_XML} width={width} height={height} />
      {/* The cover is hinged at the spine, 20 units in from the left of 280. */}
      <Animated.View style={{ position: "absolute", transformOrigin: "7.14% 50%", transform: [{ scaleX: cover }] }}>
        <SvgXml xml={coverXml(shown, id)} width={width} height={height} />
      </Animated.View>
    </View>
  );
}
