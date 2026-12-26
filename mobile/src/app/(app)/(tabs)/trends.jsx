import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BarChart } from "../../../components/BarChart";
import { RankedList } from "../../../components/RankedList";
import { Button, Card, DoubleRule, Empty, Page, Segmented, Text } from "../../../components/ui";
import { useBook } from "../../../lib/book";
import { currentMonthKey, formatMoney, monthKeyOf, monthTitle, roundMoney, shiftMonth, shortMonth, sumAmounts } from "../../../lib/format";
import { useTheme } from "../../../lib/theme";

function changeText(now, before) {
  const difference = roundMoney(now - before);
  if (!difference) return "No change";
  return `${formatMoney(Math.abs(difference))} ${difference > 0 ? "more" : "less"}`;
}

function rankedTotals(field, expenses, earlier) {
  const names = [...new Set(expenses.map((expense) => expense[field]))];
  return names
    .map((name) => {
      const value = sumAmounts(expenses.filter((expense) => expense[field] === name));
      const before = sumAmounts(earlier.filter((expense) => expense[field] === name));
      return { name, value, note: before ? changeText(value, before) : "" };
    })
    .sort((a, b) => b.value - a.value);
}

function Legend({ name }) {
  const { colors } = useTheme();
  const entry = (label, color) => (
    <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: color }} />
      <Text size={13} tone="text2">{label}</Text>
    </View>
  );
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 12 }}>{[entry(name, colors.accent), entry("Everything else", colors.bar)]}</View>;
}

export default function Trends() {
  const { expenses, error, load, setPeriod, setMonthKey } = useBook();
  const [range, setRange] = useState(6);
  const [chosen, setChosen] = useState(null); // { field: "category" | "paymentMethod", name }

  const lastMonth = currentMonthKey();
  const months = Array.from({ length: range }, (_, index) => shiftMonth(lastMonth, index - range + 1));
  const between = (from, to) => (expenses || []).filter(({ date }) => monthKeyOf(date) >= from && monthKeyOf(date) <= to);
  const inRange = between(months[0], lastMonth);
  const earlier = between(shiftMonth(months[0], -range), shiftMonth(months[0], -1));

  // Something chosen in a longer range may not appear in this one.
  const selection = chosen && inRange.some((expense) => expense[chosen.field] === chosen.name) ? chosen : null;
  const isChosen = (expense) => !selection || expense[selection.field] === selection.name;
  const total = sumAmounts(inRange.filter(isChosen));
  const before = sumAmounts(earlier.filter(isChosen));
  const earlierText = `the ${range} months before`;
  const label = !selection
    ? `Spent in ${range} months`
    : selection.field === "category"
      ? `Spent on ${selection.name} in ${range} months`
      : `Paid by ${selection.name.toLowerCase()} in ${range} months`;

  const toggle = (field) => (name) => setChosen(selection?.field === field && selection.name === name ? null : { field, name });

  function openMonth(month) {
    setPeriod("month");
    setMonthKey(month);
    router.navigate("/");
  }

  if (!expenses) {
    return (
      <Page>
        <Text size={28} medium accessibilityRole="header">Trends</Text>
        <Card>{error ? <Empty title="Couldn't load your trends" text={error} action={<Button label="Try again" onPress={load} />} /> : <Empty title="Loading your trends" />}</Card>
      </Page>
    );
  }

  return (
    <Page>
      <Text size={28} medium accessibilityRole="header">Trends</Text>
      <Segmented label="Period" value={range} onChange={setRange} options={[[6, "6 months"], [12, "12 months"], [24, "24 months"]]} />
      <Card>
        <Text tone="text2">{label}</Text>
        <DoubleRule thick><Text size={30} medium>{formatMoney(total)}</Text></DoubleRule>
        <Text size={13} tone="text3" style={{ marginTop: 12 }}>
          {!before ? `Nothing recorded in ${earlierText}` : total === before ? `Same as ${earlierText}` : `${changeText(total, before)} than ${earlierText}`}
        </Text>
        {selection ? <Legend name={selection.name} /> : null}
        <View style={{ height: 8 }} />
        <BarChart
          bars={months.map((month, index) => {
            const items = inRange.filter((expense) => monthKeyOf(expense.date) === month);
            const value = sumAmounts(items);
            const part = sumAmounts(items.filter(isChosen));
            return {
              key: month, value, part,
              tick: (range - 1 - index) % Math.ceil(range / 6) ? "" : shortMonth(month),
              label: selection ? `${monthTitle(month)}, ${formatMoney(part)} of ${formatMoney(value)}` : `${monthTitle(month)}, ${formatMoney(value)}`,
            };
          })}
          highlight={Boolean(selection)}
          emptyText={`No entries in the last ${range} months`}
          onSelect={openMonth}
        />
      </Card>
      <Card>
        <Text size={16} medium style={{ marginBottom: 8 }}>By category</Text>
        <RankedList items={rankedTotals("category", inRange, earlier)} selected={selection?.field === "category" ? selection.name : null} onSelect={toggle("category")} />
      </Card>
      <Card>
        <Text size={16} medium style={{ marginBottom: 8 }}>By payment method</Text>
        <RankedList items={rankedTotals("paymentMethod", inRange, earlier)} selected={selection?.field === "paymentMethod" ? selection.name : null} onSelect={toggle("paymentMethod")} />
      </Card>
    </Page>
  );
}
