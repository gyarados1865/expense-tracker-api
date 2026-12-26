import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, PanResponder, View } from "react-native";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { EASE } from "../lib/motion";
import { COIN_VIEWS, WALLET_VIEWS } from "../lib/pictures";
import { useReducedMotion } from "../lib/use-reduced-motion";

const TURNS = 21;
const RESTING_TURN = 6;
const COIN_TURNS = 12;

/**
 * Shows one view out of sheets that hold a grid of them. Every sheet stays in
 * place, so that nothing has to load halfway through a turn.
 */
function View3D({ sheets, view, columns, rows, size }) {
  const perSheet = columns * rows;
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }}>
      {sheets.map((source, index) => {
        const isOn = Math.floor(view / perSheet) === index;
        const at = isOn ? view % perSheet : 0;
        return (
          <Image
            key={index} source={source} resizeMode="stretch" fadeDuration={0}
            style={{
              position: "absolute", width: size * columns, height: size * rows, opacity: isOn ? 1 : 0,
              transform: [{ translateX: -(at % columns) * size }, { translateY: -Math.floor(at / columns) * size }],
            }}
          />
        );
      })}
    </View>
  );
}

/**
 * The 3D wallet. A finger that drags it sideways turns it, and it swings a
 * little when `swingKey` changes. A coin drops in when `coinKey` changes to
 * anything but zero.
 */
export function Wallet({ size, swingKey, coinKey = 0 }) {
  const reducedMotion = useReducedMotion();
  const [view, setView] = useState(reducedMotion ? RESTING_TURN : TURNS - 1);
  const [coinView, setCoinView] = useState(0);
  const turn = useRef({ shown: view, target: RESTING_TURN, frame: 0, dragFrom: 0 }).current;
  const fall = useRef(new Animated.Value(0)).current;
  const squash = useRef(new Animated.Value(0)).current;

  const turnTo = useCallback((target) => {
    turn.target = Math.min(Math.max(target, 0), TURNS - 1);
    const step = () => {
      turn.shown += (turn.target - turn.shown) * 0.14;
      if (Math.abs(turn.target - turn.shown) < 0.05) turn.shown = turn.target;
      setView(Math.round(turn.shown));
      // Runs only while there is some way left to turn.
      turn.frame = turn.shown === turn.target ? 0 : requestAnimationFrame(step);
    };
    if (!turn.frame) turn.frame = requestAnimationFrame(step);
  }, [turn]);

  useEffect(() => () => cancelAnimationFrame(turn.frame), [turn]);

  // Turns to the front as it appears, and swings when the page turns to another month.
  useEffect(() => {
    if (reducedMotion) {
      setView(RESTING_TURN);
      return undefined;
    }
    turnTo(turn.shown > 13 ? 1 : 17);
    const back = setTimeout(() => turnTo(RESTING_TURN), 260);
    return () => clearTimeout(back);
  }, [swingKey, reducedMotion, turn, turnTo]);

  useEffect(() => {
    if (!coinKey || reducedMotion) return undefined;
    let frame;
    const start = Date.now();
    const spin = () => {
      setCoinView(Math.floor((Date.now() - start) / 35) % COIN_TURNS);
      frame = requestAnimationFrame(spin);
    };
    frame = requestAnimationFrame(spin);
    fall.setValue(0);
    Animated.sequence([
      Animated.timing(fall, { toValue: 1, duration: 860, delay: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(squash, { toValue: 1, duration: 110, easing: EASE, useNativeDriver: true }),
      Animated.timing(squash, { toValue: 0, duration: 220, easing: EASE, useNativeDriver: true }),
    ]).start(() => cancelAnimationFrame(frame));
    return () => cancelAnimationFrame(frame);
  }, [coinKey, reducedMotion, fall, squash]);

  const pan = useRef(PanResponder.create({
    // Only a sideways drag turns it, so the page still scrolls from here.
    onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 4 && Math.abs(dx) > Math.abs(dy),
    onPanResponderGrant: () => { turn.dragFrom = turn.target; },
    onPanResponderMove: (_, { dx }) => turnTo(turn.dragFrom + dx / 9),
    onPanResponderTerminationRequest: () => false,
  })).current;

  const coin = size * 0.3;
  return (
    <View {...pan.panHandlers} aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size * 0.2} viewBox="0 0 100 20" style={{ position: "absolute", bottom: size * 0.03 }}>
        <Defs>
          <RadialGradient id="ground" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#111214" stopOpacity="0.32" />
            <Stop offset="1" stopColor="#111214" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="50" cy="10" rx="40" ry="9" fill="url(#ground)" />
      </Svg>
      {coinKey && !reducedMotion ? (
        <Animated.View
          style={{
            position: "absolute", left: size * 0.36, opacity: fall.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0, 1, 1] }),
            transform: [{ translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.45, size * 0.3] }) }],
          }}
        >
          <View3D sheets={COIN_VIEWS} view={coinView} columns={COIN_TURNS} rows={1} size={coin} />
        </Animated.View>
      ) : null}
      <Animated.View style={{ transform: [{ scaleY: squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] }) }, { scaleX: squash.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>
        <View3D sheets={WALLET_VIEWS} view={view} columns={4} rows={3} size={size} />
      </Animated.View>
    </View>
  );
}
