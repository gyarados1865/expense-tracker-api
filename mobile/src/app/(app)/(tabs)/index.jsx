import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SectionList, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarChart } from "../../../components/BarChart";
import { Calendar } from "../../../components/Calendar";
import { CategoryTiles } from "../../../components/CategoryTiles";
import { DayPanel } from "../../../components/DayPanel";
import { ExpenseRow } from "../../../components/ExpenseRow";
import { Gauge } from "../../../components/Gauge";
import { Hero } from "../../../components/Hero";
import { Rise } from "../../../components/Rise";
import { TopBar } from "../../../components/TopBar";
import { Button, Card, Choices, DOCK_SPACE, Empty, PAGE_WIDTH, SearchField, Text, Title, useRefresh } from "../../../components/ui";
import { useBook } from "../../../lib/book";
import { confirmDelete } from "../../../lib/confirm";
import { dailyBars, daysWithSpending, groupByDay, monthlyBars, totalsBy } from "../../../lib/figures";
import {
  countEntries, countOf, currentMonthKey, dayTitle, formatMoney, monthKeyOf, monthName, monthTitle, shiftMonth, sumAmounts, toIsoDate,
} from "../../../lib/format";
import { categoryLook } from "../../../lib/rules";
import { useTheme } from "../../../lib/theme";

const TILES = 4;
const ALL = "All";

/** The figures under the chart, two in a row. */
function Numbers({ items }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 16, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.line }}>
      {items.map(([name, value, detail]) => (
        <View key={name} accessible style={{ width: "50%", paddingRight: 12 }}>
          <Text size={13} tone="text3">{name}</Text>
          <Text size={18}>{value}</Text>
          {detail ? <Text size={13} tone="text3" numberOfLines={1}>{detail}</Text> : null}
        </View>
      ))}
    </View>
  );
}

export default function Home() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const list = useRef(null);
  const { expenses, error, load, remove, categories, budget, period, setPeriod, monthKey, setMonthKey, changedId, coins } = useBook();
  const [search, setSearch] = useState("");
  const [day, setDay] = useState(null);
  const [category, setCategory] = useState(null); // the one the list is limited to
  const [shownCategory, setShownCategory] = useState(null); // the one the gauge shows
  const [problem, setProblem] = useState("");
  const [refresh, refreshControl] = useRefresh(load);

  const isMonth = period === "month";
  const today = toIsoDate(new Date());
  const all = useMemo(() => expenses || [], [expenses]);
  const inPeriod = useMemo(
    () => (isMonth ? all.filter((expense) => monthKeyOf(expense.date) === monthKey) : all),
    [all, isMonth, monthKey]
  );
  const days = useMemo(() => daysWithSpending(inPeriod), [inPeriod]);
  const totals = useMemo(() => totalsBy("category", inPeriod), [inPeriod]);
  const range = useMemo(() => {
    const months = all.map((expense) => monthKeyOf(expense.date)).sort();
    const current = currentMonthKey();
    return { first: months[0] < current ? months[0] : current, last: months[months.length - 1] > current ? months[months.length - 1] : current };
  }, [all]);

  // A chosen day belongs to one month and is forgotten outside it. Only a day
  // with spending limits the list; an empty one offers to add to it.
  const chosenDay = isMonth && day && monthKeyOf(day) === monthKey ? day : null;
  const listDay = chosenDay && days.has(chosenDay) ? chosenDay : null;
  const wanted = search.trim().toLowerCase();
  const visible = inPeriod.filter((expense) =>
    (!listDay || expense.date === listDay) && (!category || expense.category === category) && expense.title.toLowerCase().includes(wanted));

  const chooseDay = useCallback((date) => setDay((current) => (current === date ? null : date)), []);
  const turnMonth = useCallback((by) => setMonthKey((current) => shiftMonth(current, by)), [setMonthKey]);
  const showInGauge = useCallback((name) => {
    setShownCategory(name);
    setCategory((current) => (current ? name : null));
  }, []);
  const limitTo = useCallback((name) => {
    setCategory(name);
    if (name) setShownCategory(name);
  }, []);
  const selectBar = useCallback((key) => {
    if (isMonth) return chooseDay(key);
    setPeriod("month");
    return setMonthKey(key);
  }, [isMonth, chooseDay, setPeriod, setMonthKey]);

  // A new expense is in no filter's way, and the coin that stands for it drops at the top.
  const seenCoins = useRef(coins);
  useEffect(() => {
    if (seenCoins.current === coins) return;
    seenCoins.current = coins;
    setSearch("");
    setCategory(null);
    setDay(null);
    list.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true });
  }, [coins]);

  function askToDelete(expense) {
    confirmDelete(expense, async () => {
      setProblem("");
      try {
        await remove(expense.id);
      } catch (failure) {
        setProblem(failure.message);
      }
    });
  }

  const width = Math.min(window.width, PAGE_WIDTH) - 32;
  const periodName = isMonth ? monthTitle(monthKey) : "all time";

  // Kept as it is while the list below is searched.
  const overview = useMemo(() => {
    const total = sumAmounts(inPeriod);
    const previousKey = shiftMonth(monthKey, -1);
    const previous = all.filter((expense) => monthKeyOf(expense.date) === previousKey);
    const note = !isMonth
      ? countEntries(inPeriod.length)
      : previous.length ? `${monthName(previousKey)} was ${formatMoney(sumAmounts(previous))}` : `No entries in ${monthName(previousKey)}`;
    const highest = inPeriod.reduce((max, expense) => (expense.amount > (max?.amount || 0) ? expense : max), null);
    const names = [...new Set([...totals.map(({ name }) => name), ...categories])].slice(0, TILES);

    return (
      <>
        <Rise>
          <Hero
            width={width} isMonth={isMonth} monthKey={monthKey} range={range} total={total} note={note} budget={budget} today={today}
            coins={all.length ? coins : 0} onPeriod={setPeriod} onMonth={turnMonth}
          />
        </Rise>
        <Rise index={1}><CategoryTiles width={width} items={names.map((name) => ({ name, value: totals.find((item) => item.name === name)?.value || 0 }))} /></Rise>
        {isMonth ? (
          <Rise index={2}>
            <Card style={{ gap: 20 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <Text size={18} medium accessibilityRole="header">Calendar</Text>
                {days.size ? <Text size={14} tone="text3">{countOf(days.size, "day", "days")} with spending</Text> : null}
              </View>
              <Calendar width={width - 40} monthKey={monthKey} days={days} selected={chosenDay} today={today} onSelect={chooseDay} />
              <DayPanel day={chosenDay} days={days} expenses={inPeriod} />
            </Card>
          </Rise>
        ) : null}
        <Rise index={3}>
          <Card style={{ gap: 16 }}>
            <Text size={18} medium accessibilityRole="header">By category</Text>
            <Gauge width={width - 40} totals={totals} selected={category || shownCategory} isFiltered={Boolean(category)} onSelect={showInGauge} onFilter={limitTo} />
          </Card>
        </Rise>
        <Card style={{ gap: 20 }}>
          <Text size={18} medium accessibilityRole="header">{isMonth ? "Spending by day" : "Spending by month"}</Text>
          <BarChart
            bars={isMonth ? dailyBars(monthKey, days) : monthlyBars(range, all)}
            selected={chosenDay} emptyText={`No entries in ${periodName}`} onSelect={selectBar}
          />
          <Numbers
            items={[
              ["Entries", String(inPeriod.length)],
              ["Average entry", formatMoney(inPeriod.length ? Math.round(total / inPeriod.length) : 0)],
              ["Highest entry", highest ? formatMoney(highest.amount) : "None", highest?.title],
              ["All time", formatMoney(sumAmounts(all))],
            ]}
          />
        </Card>
      </>
    );
  }, [all, inPeriod, days, totals, categories, range, budget, coins, width, isMonth, monthKey, today, chosenDay, category, shownCategory,
    periodName, setPeriod, turnMonth, chooseDay, showInGauge, limitTo, selectBar]);

  const filterNames = [ALL, ...new Set([...totals.map(({ name }) => name), ...(category ? [category] : [])])];
  const header = (
    <View style={{ gap: 12, paddingBottom: 16 }}>
      <TopBar />
      {expenses ? (
        <>
          {overview}
          <Title style={{ marginTop: 20 }}>Expenses</Title>
          <SearchField label="Search titles" value={search} onChange={setSearch} />
          {filterNames.length > 2 ? (
            <Choices isScrolling options={filterNames} value={category || ALL} onChange={(name) => limitTo(name === ALL || name === category ? null : name)} look={(name) => (name === ALL ? {} : { dot: categoryLook(name).color })} />
          ) : null}
          {listDay ? <Button small label={`Show all of ${monthName(monthKey)}`} onPress={() => setDay(null)} /> : null}
          {error || problem ? <Text tone="danger">{problem || error}</Text> : null}
        </>
      ) : null}
    </View>
  );

  let empty = <Empty picture="receipt" title={`No entries in ${periodName}`} action={<Button small label="Show all time" onPress={() => setPeriod("all")} />} />;
  if (!expenses) empty = error ? <Empty title="Couldn't load your expenses" text={error} action={<Button small label="Try again" onPress={refresh} />} /> : <Empty title="Loading your expenses" />;
  else if (!all.length) empty = <Empty picture="receipt" title="Nothing recorded yet" text="Add an expense and it is listed here under its day" />;
  else if (inPeriod.length) empty = <Empty picture="magnifier" title="Nothing matches" action={<Button small label="Clear search" onPress={() => { setSearch(""); setDay(null); setCategory(null); }} />} />;

  return (
    <SectionList
      ref={list}
      sections={groupByDay(visible)}
      keyExtractor={(expense) => expense.id}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
      contentContainerStyle={{ width: "100%", maxWidth: PAGE_WIDTH, alignSelf: "center", padding: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + DOCK_SPACE }}
      ListHeaderComponent={header}
      ListEmptyComponent={<Card style={{ padding: 0 }}>{empty}</Card>}
      renderSectionHeader={({ section }) => (
        <View style={{ flexDirection: "row", justifyContent: "space-between", paddingTop: 16, paddingBottom: 8, paddingHorizontal: 16 }}>
          <Text size={14} medium>{dayTitle(section.date, !isMonth)}</Text>
          {section.data.length > 1 ? <Text size={14} tone="text3">{formatMoney(sumAmounts(section.data))}</Text> : null}
        </View>
      )}
      renderItem={({ item, index, section }) => (
        <ExpenseRow
          expense={item} isFirst={index === 0} isLast={index === section.data.length - 1} isChanged={item.id === changedId}
          onEdit={({ id }) => router.push({ pathname: "/entry", params: { id } })} onDelete={askToDelete}
        />
      )}
      ListFooterComponent={visible.length ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 24, paddingHorizontal: 16 }}>
          <Text tone="text2">{visible.length < inPeriod.length ? `${visible.length} of ${countEntries(inPeriod.length)}` : "Total"}</Text>
          <Text light size={26}>{formatMoney(sumAmounts(visible))}</Text>
        </View>
      ) : null}
    />
  );
}
