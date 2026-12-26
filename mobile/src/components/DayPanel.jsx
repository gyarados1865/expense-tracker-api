import { router } from "expo-router";
import { View } from "react-native";
import { totalsBy } from "../lib/figures";
import { countEntries, dayName, formatMoney, formatNumber } from "../lib/format";
import { Meter } from "./Stripes";
import { Button, Tag, Text } from "./ui";

const SHOWN = 3;

/** What the chosen day was spent on, or the busiest one when none is chosen. */
export function DayPanel({ day, days, expenses }) {
  const date = day || [...days].sort((a, b) => b[1].value - a[1].value)[0]?.[0];
  if (!date) return <Text size={14} tone="text3">Pick a day to add an expense to it</Text>;

  const spent = days.get(date);
  const totals = totalsBy("category", expenses.filter((expense) => expense.date === date));
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 4 }}>
        <Text size={26}>{dayName(date)}</Text>
        <Tag>{!spent ? "Nothing spent" : day ? countEntries(spent.count) : "Busiest day"}</Tag>
        {spent ? <Text size={18} style={{ marginLeft: "auto" }}>{formatMoney(spent.value)}</Text> : null}
      </View>
      {totals.slice(0, SHOWN).map(({ name, value }) => (
        <View key={name} style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
            <Text size={14} numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
            <Text size={14}>{formatNumber(value)}</Text>
          </View>
          <Meter share={value / spent.value} height={20} />
        </View>
      ))}
      {totals.length > SHOWN ? <Text size={14} tone="text3">And {totals.length - SHOWN} more</Text> : null}
      {spent ? null : (
        <Button small icon="plus" label="Add to this day" onPress={() => router.push({ pathname: "/entry", params: { date } })} style={{ alignSelf: "flex-start" }} />
      )}
    </View>
  );
}
