import { router } from "expo-router";
import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { BarChart } from "../../../components/BarChart";
import { RankedList } from "../../../components/RankedList";
import { Rise } from "../../../components/Rise";
import { Stripes } from "../../../components/Stripes";
import { Button, Card, Empty, Figure, LimeCard, Page, PAGE_WIDTH, Segmented, Text, Title } from "../../../components/ui";
import { useBook } from "../../../lib/book";
import { totalsBy } from "../../../lib/figures";
import { currentMonthKey, formatMoney, monthKeyOf, monthTitle, roundMoney, shiftMonth, shortMonth, sumAmounts } from "../../../lib/format";
import { categoryLook } from "../../../lib/rules";
import { useTheme } from "../../../lib/theme";

function changeText(now, before) {
  const difference = roundMoney(now - before);
  if (!difference) return "No change";
  return `${formatMoney(Math.abs(difference))} ${difference > 0 ? "more" : "less"}`;
}

function rankedTotals(field, expenses, earlier) {
  const before = totalsBy(field, earlier);
  return totalsBy(field, expenses).map(({ name, value }) => {
    const last = before.find((item) => item.name === name);
    return { name, value, note: last ? changeText(value, last.value) : "", color: field === "category" ? categoryLook(name).color : null };
  });
}

function Legend({ name }) {
  const { colors } = useTheme();
  const swatch = { width: 16, height: 16, borderRadius: 5, overflow: "hidden" };
  const row = { flexDirection: "row", alignItems: "center", gap: 8 };
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4 }}>
      <View style={row}><View style={[swatch, { backgroundColor: colors.lead }]} /><Text size={14} tone="text2">{name}</Text></View>
      <View style={row}><View style={swatch}><Stripes /></View><Text size={14} tone="text2">Everything else</Text></View>
    </View>
  );
}

export default function Trends() {
  const window = useWindowDimensions();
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
      <Page hasDock>
        <Title>Trends</Title>
        <Card>{error ? <Empty title="Couldn't load your trends" text={error} action={<Button small label="Try again" onPress={load} />} /> : <Empty title="Loading your trends" />}</Card>
      </Page>
    );
  }

  return (
    <Page hasDock>
      <Title>Trends</Title>
      <Segmented label="Period" value={range} onChange={setRange} options={[[6, "6 months"], [12, "12 months"], [24, "24 months"]]} />
      <Rise>
        <LimeCard style={{ gap: 8 }}>
          <Text tone="text2">{label}</Text>
          <Figure value={total} format={formatMoney} room={Math.min(window.width, PAGE_WIDTH) - 72} />
          <Text size={14} tone="text2">
            {!before ? `Nothing recorded in ${earlierText}` : total === before ? `Same as ${earlierText}` : `${changeText(total, before)} than ${earlierText}`}
          </Text>
          {selection ? (
            <View style={{ gap: 12, marginTop: 8 }}>
              <Legend name={selection.name} />
              <Button small kind="solid" label="Show all spending" onPress={() => setChosen(null)} style={{ alignSelf: "flex-start" }} />
            </View>
          ) : null}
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
        </LimeCard>
      </Rise>
      <Rise index={1}>
        <Card style={{ gap: 12 }}>
          <Text size={18} medium accessibilityRole="header">By category</Text>
          <RankedList items={rankedTotals("category", inRange, earlier)} selected={selection?.field === "category" ? selection.name : null} onSelect={toggle("category")} />
        </Card>
      </Rise>
      <Rise index={2}>
        <Card style={{ gap: 12 }}>
          <Text size={18} medium accessibilityRole="header">By payment method</Text>
          <RankedList items={rankedTotals("paymentMethod", inRange, earlier)} selected={selection?.field === "paymentMethod" ? selection.name : null} onSelect={toggle("paymentMethod")} />
        </Card>
      </Rise>
    </Page>
  );
}
