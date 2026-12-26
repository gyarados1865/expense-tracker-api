import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, SectionList, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarChart } from "../../../components/BarChart";
import { Icon } from "../../../components/Icon";
import { Khata } from "../../../components/Khata";
import { Button, Card, DoubleRule, Empty, IconButton, Segmented, Text } from "../../../components/ui";
import { useBook } from "../../../lib/book";
import {
  countEntries, currentMonthKey, dayTitle, formatMoney, formatNumber, monthKeyOf, monthName, monthTitle, shiftMonth, shortMonth, sumAmounts,
} from "../../../lib/format";
import { fonts, useTheme } from "../../../lib/theme";

function dailyBars(monthKey, expenses) {
  const [year, month] = monthKey.split("-").map(Number);
  return Array.from({ length: new Date(year, month, 0).getDate() }, (_, index) => {
    const key = `${monthKey}-${String(index + 1).padStart(2, "0")}`;
    const items = expenses.filter((expense) => expense.date === key);
    const value = sumAmounts(items);
    return {
      key, value,
      tick: index === 0 || (index + 1) % 5 === 0 ? String(index + 1) : "",
      label: `${dayTitle(key)}, ${formatMoney(value)}, ${countEntries(items.length)}`,
    };
  });
}

function monthlyBars(first, last, expenses) {
  const bars = [];
  for (let key = first; key <= last; key = shiftMonth(key, 1)) {
    const items = expenses.filter((expense) => monthKeyOf(expense.date) === key);
    const value = sumAmounts(items);
    bars.push({ key, value, tick: shortMonth(key), label: `${monthTitle(key)}, ${formatMoney(value)}, ${countEntries(items.length)}` });
  }
  const shown = bars.slice(-24);
  // Twelve month names are as many as fit beside each other.
  const every = Math.ceil(shown.length / 8);
  return shown.map((bar, index) => ({ ...bar, tick: (shown.length - 1 - index) % every ? "" : bar.tick }));
}

function groupByDay(expenses) {
  const days = new Map();
  for (const expense of expenses) days.set(expense.date, [...(days.get(expense.date) || []), expense]);
  return [...days].map(([date, data]) => ({ date, data }));
}

export default function Book() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { expenses, error, load, period, setPeriod, monthKey, setMonthKey, changedId } = useBook();
  const [search, setSearch] = useState("");
  const [day, setDay] = useState(null);
  const [isRefreshing, setRefreshing] = useState(false);

  const isMonth = period === "month";
  const all = useMemo(() => expenses || [], [expenses]);
  const inPeriod = useMemo(
    () => (isMonth ? all.filter((expense) => monthKeyOf(expense.date) === monthKey) : all),
    [all, isMonth, monthKey]
  );
  // A chosen day belongs to one month and is forgotten outside it.
  const chosenDay = isMonth && day && monthKeyOf(day) === monthKey ? day : null;
  const wanted = search.trim().toLowerCase();
  const visible = inPeriod.filter((expense) =>
    (!chosenDay || expense.date === chosenDay) && expense.title.toLowerCase().includes(wanted));

  const current = currentMonthKey();
  const months = all.map((expense) => monthKeyOf(expense.date)).sort();
  const first = months[0] < current ? months[0] : current;
  const last = months[months.length - 1] > current ? months[months.length - 1] : current;

  const total = formatMoney(sumAmounts(inPeriod));
  // The total and the book share a line. A long total gets smaller, and on the
  // narrowest phones it takes the book's place. A digit is about half as wide as it is tall.
  const bookWidth = Math.min(width * 0.29, 160);
  const room = width - 88 - bookWidth;
  const totalSize = total.length * 16 <= room ? 30 : 24;
  const hasRoomForBook = total.length * 13 <= room;
  const titleSize = width < 360 ? 24 : 28;
  const previousKey = shiftMonth(monthKey, -1);
  const previous = all.filter((expense) => monthKeyOf(expense.date) === previousKey);
  const note = !isMonth
    ? countEntries(inPeriod.length)
    : previous.length ? `${monthName(previousKey)} was ${formatMoney(sumAmounts(previous))}` : `No entries in ${monthName(previousKey)}`;

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function selectBar(key) {
    if (isMonth) return setDay(chosenDay === key ? null : key);
    setPeriod("month");
    return setMonthKey(key);
  }

  const header = (
    <View style={{ gap: 16, paddingBottom: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
        <Text size={titleSize} medium accessibilityRole="header">
          {isMonth ? <>{monthName(monthKey)} <Text size={titleSize} medium tone="text3">{monthKey.slice(0, 4)}</Text></> : "All time"}
        </Text>
        {isMonth ? (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <IconButton name="left" label="Previous month" disabled={monthKey <= first} onPress={() => setMonthKey(shiftMonth(monthKey, -1))} />
            <IconButton name="right" label="Next month" disabled={monthKey >= last} onPress={() => setMonthKey(shiftMonth(monthKey, 1))} />
          </View>
        ) : null}
      </View>
      <Segmented label="Period" value={period} onChange={setPeriod} options={[["month", "Month"], ["all", "All time"]]} />

      <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text tone="text2">{isMonth ? `Spent in ${monthName(monthKey)}` : "Spent in total"}</Text>
          <DoubleRule thick><Text size={totalSize} medium>{total}</Text></DoubleRule>
          <Text size={13} tone="text3" style={{ marginTop: 8 }}>{note}</Text>
        </View>
        {hasRoomForBook ? <Khata label={isMonth ? monthTitle(monthKey) : "All time"} width={bookWidth} /> : null}
      </Card>

      <Card>
        <Text size={16} medium>{isMonth ? "Spending by day" : "Spending by month"}</Text>
        <BarChart
          bars={isMonth ? dailyBars(monthKey, inPeriod) : monthlyBars(first, last, all)}
          selected={chosenDay}
          emptyText={`No entries in ${isMonth ? monthTitle(monthKey) : "all time"}`}
          onSelect={selectBar}
        />
      </Card>

      <View>
        <View style={{ position: "absolute", top: 14, left: 12, zIndex: 1 }}><Icon name="search" color={colors.text3} /></View>
        <TextInput
          accessibilityLabel="Search titles" placeholder="Search titles" placeholderTextColor={colors.text3}
          value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing"
          style={{ height: 48, paddingLeft: 40, paddingRight: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16 }}
        />
      </View>
      {chosenDay ? <Button label={`Show all of ${monthName(monthKey)}`} onPress={() => setDay(null)} /> : null}
      {error && expenses ? <Text tone="danger">{error}</Text> : null}
    </View>
  );

  let empty = <Empty title={`No entries in ${isMonth ? monthTitle(monthKey) : "all time"}`} />;
  if (!expenses) empty = error ? <Empty title="Couldn't load your book" text={error} action={<Button label="Try again" onPress={refresh} />} /> : <Empty title="Loading your book" />;
  else if (!all.length) empty = <Empty title="Nothing recorded yet" text="Add an expense and it is listed here under its day" />;
  else if (inPeriod.length) empty = <Empty title="Nothing matches" action={<Button label="Clear search" onPress={() => { setSearch(""); setDay(null); }} />} />;

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        sections={groupByDay(visible)}
        keyExtractor={(expense) => expense.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.text3} />}
        contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: 104 }}
        ListHeaderComponent={header}
        ListEmptyComponent={<Card style={{ padding: 0 }}>{empty}</Card>}
        renderSectionHeader={({ section }) => (
          <View style={{ flexDirection: "row", justifyContent: "space-between", paddingTop: 16, paddingBottom: 8, paddingHorizontal: 4 }}>
            <Text size={13} medium>{dayTitle(section.date, !isMonth)}</Text>
            {section.data.length > 1 ? <Text size={13} tone="text3">{formatMoney(sumAmounts(section.data))}</Text> : null}
          </View>
        )}
        renderItem={({ item, index, section }) => {
          const isFirst = index === 0;
          const isLast = index === section.data.length - 1;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${formatMoney(item.amount)}, ${item.category}, ${item.paymentMethod}`}
              accessibilityHint="Opens the entry to edit it"
              onPress={() => router.push({ pathname: "/entry", params: { id: item.id } })}
              style={({ pressed }) => ({
                flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16, paddingVertical: 12,
                backgroundColor: pressed ? colors.raised : item.id === changedId ? colors.accentWash : colors.surface,
                borderWidth: 1, borderColor: colors.line, borderTopWidth: isFirst ? 1 : 0,
                borderTopLeftRadius: isFirst ? 12 : 0, borderTopRightRadius: isFirst ? 12 : 0,
                borderBottomLeftRadius: isLast ? 12 : 0, borderBottomRightRadius: isLast ? 12 : 0,
              })}
            >
              <View style={{ flex: 1 }}>
                <Text medium>{item.title}</Text>
                <Text size={13} tone="text2">{item.category} · {item.paymentMethod}</Text>
              </View>
              <Text medium>{formatNumber(item.amount)}</Text>
            </Pressable>
          );
        }}
        ListFooterComponent={visible.length ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 24, paddingHorizontal: 16 }}>
            <Text tone="text2">{visible.length < inPeriod.length ? `${visible.length} of ${countEntries(inPeriod.length)}` : "Total"}</Text>
            <DoubleRule><Text size={16} medium>{formatMoney(sumAmounts(visible))}</Text></DoubleRule>
          </View>
        ) : null}
      />
      {expenses ? (
        <View style={{ position: "absolute", right: 16, bottom: 16 }}>
          <Button kind="primary" label="Add expense" icon={<Icon name="plus" color={colors.onSolid} />} onPress={() => router.push("/entry")} />
        </View>
      ) : null}
    </View>
  );
}
