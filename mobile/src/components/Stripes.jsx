import { useState } from "react";
import { Animated, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useGlide } from "../lib/motion";
import { useTheme } from "../lib/theme";

const APART = 7.3; // sideways, which makes 6 between the lines
const LEAN = 0.7;

/** Slanted lines that fill whatever they are put in. */
export function Stripes({ color, back }) {
  const { colors } = useTheme();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  let lines = "";
  for (let x = 0; x < width + height * LEAN; x += APART) lines += `M${x.toFixed(1)} 0L${(x - height * LEAN).toFixed(1)} ${height}`;
  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: Math.ceil(layout.width), height: Math.ceil(layout.height) })}
      style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden", backgroundColor: back || colors.stripeBack }}
    >
      {lines ? <Svg width={width} height={height}><Path d={lines} stroke={color || colors.stripe} strokeWidth={1} /></Svg> : null}
    </View>
  );
}

/** The solid part is a full-width bar that slides in from the left, so its round end keeps its shape. */
function Fill({ share, width, radius }) {
  const { colors } = useTheme();
  const translateX = useGlide((Math.min(Math.max(share, 0), 1) - 1) * width, 700, -width);
  return (
    <Animated.View
      style={{ position: "absolute", top: 0, bottom: 0, width, borderRadius: radius, backgroundColor: colors.lead, transform: [{ translateX }] }}
    />
  );
}

/** A bar whose solid part is `share` (0 to 1) of it. The rest is striped. */
export function Meter({ share, height = 16, radius = 8, isOver, children }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  return (
    <View
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={{ height, borderRadius: radius, overflow: "hidden" }}
    >
      <Stripes color={isOver ? "#ffffff" : undefined} back={isOver ? colors.danger : undefined} />
      {width ? <Fill share={share} width={width} radius={radius} /> : null}
      {width && children ? children(width) : null}
    </View>
  );
}
