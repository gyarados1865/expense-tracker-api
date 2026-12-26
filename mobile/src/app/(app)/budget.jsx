import { router } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { Rise } from "../../components/Rise";
import { Slider } from "../../components/Slider";
import { AmountField, Button, Chip, FormProblem, IconButton, Page, Picture, Text } from "../../components/ui";
import { checkAmount, parseAmount } from "../../lib/amount";
import { useBook } from "../../lib/book";
import { niceStep, roundUp } from "../../lib/figures";
import { formatMoney, monthKeyOf, monthName, roundMoney, sumAmounts, toIsoDate } from "../../lib/format";
import { budgetStatus } from "../../lib/rules";
import { useForm } from "../../lib/use-form";

const FIRST_GUESS = 20000;

/** What the months with entries say about a sensible budget. */
function suggest(expenses, budget) {
  const months = new Map();
  for (const { date, amount } of expenses) months.set(monthKeyOf(date), (months.get(monthKeyOf(date)) || 0) + amount);
  const totals = [...months.values()];
  const average = totals.length ? roundUp(totals.reduce((sum, value) => sum + value, 0) / totals.length) : 0;
  const highest = totals.length ? roundUp(Math.max(...totals)) : 0;
  const start = budget ?? (average || FIRST_GUESS);
  const max = roundUp(Math.max(start * 2, highest * 1.5, FIRST_GUESS));
  return { start, max, step: niceStep(max / 200), picks: [["Average month", average], ["Highest month", highest]].filter(([, value]) => value) };
}

export default function Budget() {
  const { expenses, budget, saveBudget, monthKey } = useBook();
  const [{ start, max, step, picks }] = useState(() => suggest(expenses || [], budget));
  const [isRemoving, setRemoving] = useState(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const form = useForm({
    initial: { amount: String(start) },
    checks: { amount: (text) => checkAmount(text) || (parseAmount(text) < 1 ? "A budget is at least Rs 1" : null) },
    onSubmit: async ({ amount }) => {
      await saveBudget(roundMoney(parseAmount(amount)));
      close();
    },
  });

  async function handleRemove() {
    setRemoving(true);
    try {
      await saveBudget(null);
      close();
    } catch (error) {
      form.setProblem(error.message);
      setRemoving(false);
    }
  }

  const amount = parseAmount(form.values.amount);
  const spent = sumAmounts((expenses || []).filter((expense) => monthKeyOf(expense.date) === monthKey));
  const status = amount > 0 ? budgetStatus(amount, spent, monthKey, toIsoDate(new Date())) : null;
  const preview = !status ? "" : status.isOver
    ? `${monthName(monthKey)} is ${formatMoney(-status.left)} over this`
    : `${formatMoney(status.left)} left in ${monthName(monthKey)}${status.perDay ? `, or ${formatMoney(status.perDay)} a day` : ""}`;

  return (
    <Page
      isForm top={Platform.OS !== "ios"}
      footer={(
        <>
          {budget === null ? null : <Button kind="danger" label="Remove" busy={isRemoving} disabled={form.busy} onPress={handleRemove} />}
          <Button kind="primary" label="Save budget" busy={form.busy} disabled={isRemoving} onPress={() => form.submit()} style={{ flex: 1 }} />
        </>
      )}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text size={20} medium accessibilityRole="header">Monthly budget</Text>
        <IconButton name="close" label="Close" onPress={close} />
      </View>
      <AmountField label="Budget for a month in rupees" {...form.bind("amount")} />
      <Slider label="Budget" value={amount > 0 ? amount : 0} max={max} step={step} valueText={formatMoney(amount)} onChange={(value) => form.change("amount", String(value))} />
      {picks.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {picks.map(([label, value]) => <Chip key={label} role="button" label={`${label}, ${formatMoney(value)}`} isOn={amount === value} onPress={() => form.change("amount", String(value))} />)}
        </View>
      ) : null}
      <Text tone="text2" accessibilityLiveRegion="polite">{preview}</Text>
      <FormProblem message={form.problem} />
      <Rise index={2} from={-40} duration={720} style={{ alignItems: "center", marginTop: 24 }}><Picture name="coins" height={180} /></Rise>
    </Page>
  );
}
