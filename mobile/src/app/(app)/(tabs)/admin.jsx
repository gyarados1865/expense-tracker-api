import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { BarChart } from "../../../components/BarChart";
import { Rise } from "../../../components/Rise";
import { Initial } from "../../../components/TopBar";
import { Button, Card, Empty, Facts, Figure, LimeCard, Page, Picture, Segmented, Text, Title, useRefresh } from "../../../components/ui";
import { useAdmin } from "../../../lib/admin";
import { countEntries, countOf, formatInstant, formatMoney, formatNumber, monthTitle, shortMonth } from "../../../lib/format";
import { useTheme } from "../../../lib/theme";

const MEASURES = {
  signups: { label: "Sign-ups", title: "Sign-ups by month", empty: "No sign-ups", say: (n) => countOf(n, "sign-up", "sign-ups") },
  active: { label: "Active", title: "Active users by month", empty: "Nobody added an entry", say: (n) => countOf(n, "active user", "active users") },
  entries: { label: "Entries", title: "Entries added by month", empty: "No entries added", say: countEntries },
  amount: { label: "Money", title: "Money recorded by month", empty: "No entries added", say: formatMoney },
};
const NEWEST_SHOWN = 5;

function ActivityChart({ months, range }) {
  const [measureKey, setMeasureKey] = useState("signups");
  const [chosen, setChosen] = useState(null);
  const measure = MEASURES[measureKey];
  const bars = useMemo(() => months.slice(-range).map((line, index) => ({
    key: line.month,
    value: line[measureKey],
    tick: (range - 1 - index) % Math.ceil(range / 6) ? "" : shortMonth(line.month),
    label: `${monthTitle(line.month)}, ${MEASURES[measureKey].say(line[measureKey])}`,
  })), [months, range, measureKey]);
  // The solid bar is the one the line above the chart describes.
  const highest = bars.reduce((best, bar) => (bar.value > best.value ? bar : best));
  const shown = bars.find((bar) => bar.key === chosen && bar.value) || highest;

  return (
    <Card style={{ gap: 16 }}>
      <Text size={18} medium accessibilityRole="header">{measure.title}</Text>
      <Segmented label="Measure" size={14} value={measureKey} onChange={setMeasureKey} options={Object.entries(MEASURES).map(([key, { label }]) => [key, label])} />
      {shown.value ? (
        <Text tone="text2" accessibilityLiveRegion="polite">
          <Text medium>{measure.say(shown.value)}</Text> in {monthTitle(shown.key)}
        </Text>
      ) : null}
      <BarChart bars={bars} selected={shown.key === chosen ? chosen : null} emptyText={`${measure.empty} in the last ${range} months`} onSelect={setChosen} />
    </Card>
  );
}

function NewestAccounts({ users }) {
  const { colors } = useTheme();
  return (
    <Card style={{ gap: 12 }}>
      <Text size={18} medium accessibilityRole="header">Newest accounts</Text>
      <View style={{ marginHorizontal: -12 }}>
        {users.slice(0, NEWEST_SHOWN).map((user) => (
          <Pressable
            key={user.id}
            accessibilityRole="button"
            accessibilityHint="Opens the account to manage it"
            onPress={() => router.push({ pathname: "/user", params: { id: user.id } })}
            style={({ pressed }) => ({
              flexDirection: "row", alignItems: "center", gap: 12,
              minHeight: 56, paddingHorizontal: 12, borderRadius: 16, backgroundColor: pressed ? colors.raised : "transparent",
            })}
          >
            <Initial name={user.name || user.email} size={36} back={colors.raised} color={colors.text} />
            <Text numberOfLines={1} style={{ flex: 1 }}>{user.name || user.email}</Text>
            <Text size={14} tone="text3">{formatInstant(user.joinedAt)}</Text>
          </Pressable>
        ))}
      </View>
      <Button label="All users" onPress={() => router.push("/users")} />
    </Card>
  );
}

export default function Overview() {
  const { activity, users, error, load } = useAdmin();
  const [range, setRange] = useState(6);
  const [refresh, refreshControl] = useRefresh(load);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!activity) {
    return (
      <Page hasDock refreshControl={refreshControl}>
        <Title>Overview</Title>
        <Card style={{ padding: 0 }}>
          {error ? <Empty title="Couldn't load the overview" text={error} action={<Button small label="Try again" onPress={refresh} />} /> : <Empty title="Loading the overview" />}
        </Card>
      </Page>
    );
  }

  const { totals, months } = activity;
  const thisMonth = months[months.length - 1];
  return (
    <Page hasDock refreshControl={refreshControl}>
      <Title>Overview</Title>
      {error ? <Text tone="danger">{error}</Text> : null}
      <Rise>
        <LimeCard style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text tone="text2">Users</Text>
            <Figure value={totals.users} format={formatNumber} room={160} />
            <Text size={14} tone="text2">
              {totals.unconfirmed
                ? `${countOf(totals.unconfirmed, "more person hasn't", "more people haven't")} confirmed their email`
                : "Everyone has confirmed their email"}
            </Text>
          </View>
          <Rise index={3} from={-32} duration={640}><Picture name="coins" height={120} /></Rise>
        </LimeCard>
      </Rise>
      <Card style={{ paddingVertical: 8 }}>
        <Facts
          items={[
            ["New this month", formatNumber(thisMonth.signups)],
            ["Active this month", formatNumber(thisMonth.active)],
            ["Entries, all time", formatNumber(totals.entries)],
            ["Recorded, all time", formatMoney(totals.amount)],
          ]}
        />
      </Card>
      <Segmented label="Period" value={range} onChange={setRange} options={[[6, "6 months"], [12, "12 months"], [24, "24 months"]]} />
      <ActivityChart months={months} range={range} />
      <NewestAccounts users={users} />
      <Text size={14} tone="text3">A user counts as active in a month when they added an entry in it. Admins never see single entries.</Text>
    </Page>
  );
}
