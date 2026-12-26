import { router } from "expo-router";
import { memo, useMemo, useRef } from "react";
import { Animated, PanResponder, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { formatMoney, monthName } from "../lib/format";
import { animateTo, Count } from "../lib/motion";
import { budgetStatus } from "../lib/rules";
import { INK, useTheme } from "../lib/theme";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { Meter } from "./Stripes";
import { Button, Figure, IconButton, LimeCard, Segmented, Text } from "./ui";
import { Wallet } from "./Wallet";

const SWIPE = 56; // how far a finger has to go to turn to another month

/** Shows the page behind the panel through its lower edge. */
function Notch({ color }) {
  return (
    <Svg width={200} height={17} style={{ position: "absolute", bottom: -1, left: "50%", marginLeft: -100 }}>
      <Path d="M0 17C28 17 24 0 52 0H148C176 0 172 17 200 17Z" fill={color} />
    </Svg>
  );
}

/** Where the month has got to. Near either end the label stops short of being cut off. */
function Today({ percent, share, width }) {
  const left = Math.min(Math.max((percent / 100) * width, 36), width - 36);
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: left - 40, width: 80, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", top: 0, bottom: 0, width: 2, backgroundColor: percent < share * 100 ? "#ffffff" : INK }} />
      <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: "#ffffff" }}><Text size={13}>Today</Text></View>
    </View>
  );
}

function Budget({ amount, spent, monthKey, today }) {
  const status = amount ? budgetStatus(amount, spent, monthKey, today) : null;
  if (!status) {
    return (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Text style={{ flex: 1 }}>How much do you want to spend in a month?</Text>
          <Button small kind="solid" label="Set a budget" onPress={() => router.push("/budget")} />
        </View>
        <View style={{ opacity: 0.7 }}><Meter share={0} height={52} radius={20} /></View>
      </View>
    );
  }

  // Past the budget, the bar stands for all that was spent and shows the excess striped.
  const share = status.isOver ? 100 / status.percent : status.percent / 100;
  const perDay = !status.perDay ? "" : status.daysLeft === 1 ? "Last day of the month" : `${formatMoney(status.perDay)} a day for ${status.daysLeft} days`;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View accessible accessibilityLabel={`${status.percent}% of the budget of ${formatMoney(amount)} used`} style={{ flex: 1, flexDirection: "row", alignItems: "baseline", gap: 8 }}>
          <Count value={status.percent}>{(percent) => <Text light size={40}>{percent}%</Text>}</Count>
          <Text size={16} numberOfLines={1} style={{ flexShrink: 1 }}>of {formatMoney(amount)}</Text>
        </View>
        <Button small kind="solid" label="Edit" name="Edit budget" onPress={() => router.push("/budget")} />
      </View>
      <Meter share={share} height={52} radius={20} isOver={status.isOver}>
        {status.monthPercent === null || status.isOver ? null : (width) => <Today percent={status.monthPercent} share={share} width={width} />}
      </Meter>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 16, rowGap: 4 }}>
        <Text medium>{status.isOver ? `${formatMoney(-status.left)} over budget` : `${formatMoney(status.left)} left`}</Text>
        {perDay ? <Text>{perDay}</Text> : null}
      </View>
    </View>
  );
}

/**
 * The lime panel: what was spent, the wallet and the budget. A sideways swipe
 * turns to another month.
 */
export const Hero = memo(function Hero({ width, isMonth, monthKey, range, total, note, budget, today, coins, onPeriod, onMonth }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const pull = useRef(new Animated.Value(0)).current;
  const hasPrevious = isMonth && monthKey > range.first;
  const hasNext = isMonth && monthKey < range.last;

  const pan = useMemo(() => {
    const letGo = () => animateTo(pull, 0, 420).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => isMonth && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderMove: (_, { dx }) => { if (!reducedMotion) pull.setValue(Math.min(Math.max(dx * 0.35, -60), 60)); },
      onPanResponderRelease: (_, { dx }) => {
        if (dx > SWIPE && hasPrevious) onMonth(-1);
        if (dx < -SWIPE && hasNext) onMonth(1);
        letGo();
      },
      onPanResponderTerminate: letGo,
      onPanResponderTerminationRequest: () => false,
    });
  }, [isMonth, hasPrevious, hasNext, onMonth, pull, reducedMotion]);

  const name = monthName(monthKey);
  const isNarrow = width < 350;
  const arrow = isNarrow ? 36 : 40;
  const inside = width - 40;
  const walletSize = width < 300 ? 112 : Math.min(width * 0.38, 200);
  // The wallet makes way for a figure too long to stand beside it.
  const hasWallet = formatMoney(total).length * 28 * 0.56 < inside - walletSize + 16;

  return (
    <View {...pan.panHandlers}>
      <LimeCard style={{ gap: 16, paddingTop: 16, paddingBottom: 36, overflow: "hidden" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: isNarrow ? 4 : 8, marginHorizontal: -4 }}>
          {isMonth ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: isNarrow ? 3 : 6 }}>
              <IconButton name="left" label="Previous month" kind="solid" size={arrow} disabled={!hasPrevious} onPress={() => onMonth(-1)} />
              {/* As wide for every month, so that the arrows stay under the finger. */}
              <Text size={16} medium accessibilityRole="header" accessibilityLabel={`${name} ${monthKey.slice(0, 4)}`} style={{ width: isNarrow ? 40 : 86, textAlign: "center" }}>
                {isNarrow && name.length > 5 ? name.slice(0, 3) : name}
              </Text>
              <IconButton name="right" label="Next month" kind="solid" size={arrow} disabled={!hasNext} onPress={() => onMonth(1)} />
            </View>
          ) : <Text size={20} medium accessibilityRole="header" style={{ marginLeft: 4 }}>All time</Text>}
          <Segmented label="Period" size={13} value={isMonth ? "month" : "all"} onChange={onPeriod} options={[["month", "Month"], ["all", "All time"]]} style={{ width: isNarrow ? 130 : 140 }} />
        </View>

        <Animated.View style={{ flexDirection: "row", alignItems: "center", minHeight: walletSize - 16, transform: [{ translateX: pull }] }}>
          <View accessible style={{ flex: 1, gap: 8, zIndex: 1 }}>
            <Text tone="text2">{isMonth ? `Spent in ${name}` : "Spent in total"}</Text>
            <Figure value={total} format={formatMoney} room={inside - (hasWallet ? walletSize - 16 : 0)} style={{ width: inside }} />
            <Text size={14} tone="text2">{note}</Text>
          </View>
          {hasWallet ? <View style={{ marginVertical: -8, marginRight: -12 }}><Wallet size={walletSize} swingKey={monthKey} coinKey={coins} /></View> : null}
        </Animated.View>

        {isMonth ? <Budget amount={budget} spent={total} monthKey={monthKey} today={today} /> : null}
      </LimeCard>
      <Notch color={colors.page} />
    </View>
  );
});
