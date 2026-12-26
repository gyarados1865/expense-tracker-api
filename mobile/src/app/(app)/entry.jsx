import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { DateField } from "../../components/DateField";
import { AmountField, Button, Choices, Field, FormProblem, IconButton, Page, Text } from "../../components/ui";
import { checkAmount, parseAmount } from "../../lib/amount";
import { useBook } from "../../lib/book";
import { confirmDelete } from "../../lib/confirm";
import { parseIsoDate, roundMoney, toIsoDate } from "../../lib/format";
import { categoryLook, PAYMENT_ICONS, PAYMENT_METHODS } from "../../lib/rules";
import { useForm } from "../../lib/use-form";

const PICKS = 8;

function checkText(label, limit) {
  return (text) => {
    if (!text.trim()) return `Enter a ${label}`;
    return text.trim().length > limit ? `Use at most ${limit} characters` : null;
  };
}

/** Opened with an `id` it edits that expense. A `category` or `date` starts a new one with them filled in. */
export default function Entry() {
  const { id, category: knownCategory = "", date: knownDate } = useLocalSearchParams();
  const { expenses, categories, save, remove } = useBook();
  const [expense] = useState(() => expenses?.find((item) => item.id === id));
  const [isDeleting, setDeleting] = useState(false);
  const [picks] = useState(() => [...new Set([...(knownCategory ? [knownCategory] : []), ...categories])].slice(0, PICKS));
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const form = useForm({
    initial: expense
      ? { ...expense, amount: String(expense.amount) }
      : { title: "", amount: "", category: knownCategory, paymentMethod: "", date: knownDate || toIsoDate(new Date()) },
    checks: {
      amount: checkAmount,
      title: checkText("title", 200),
      category: checkText("category", 60),
      paymentMethod: (value) => (value ? null : "Choose how you paid"),
      date: (value) => (parseIsoDate(value) ? null : "Enter a real date, like 2026-07-22"),
    },
    onSubmit: async ({ title, amount, category, paymentMethod, date }) => {
      const typed = category.trim();
      await save(expense?.id, {
        title: title.trim(),
        amount: roundMoney(parseAmount(amount)),
        // "food" and "Food" would become two categories, so reuse the known spelling.
        category: categories.find((name) => name.toLowerCase() === typed.toLowerCase()) || typed,
        paymentMethod,
        date,
      });
      // A new expense is shown on the home page, wherever it was added from.
      if (expense) close();
      else router.dismissTo("/");
    },
  });

  async function handleDelete() {
    setDeleting(true);
    try {
      await remove(expense.id);
      close();
    } catch (error) {
      form.setProblem(error.message);
      setDeleting(false);
    }
  }

  const typedCategory = form.values.category.trim().toLowerCase();
  return (
    <Page
      isForm top={Platform.OS !== "ios"}
      footer={(
        <>
          {expense ? <Button kind="danger" label="Delete" busy={isDeleting} disabled={form.busy} onPress={() => confirmDelete(expense, handleDelete)} /> : null}
          <Button kind="primary" label={expense ? "Save changes" : "Add expense"} busy={form.busy} disabled={isDeleting} onPress={() => form.submit()} style={{ flex: 1 }} />
        </>
      )}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text size={20} medium accessibilityRole="header">{expense ? "Edit expense" : "Add expense"}</Text>
        <IconButton name="close" label="Close" onPress={close} />
      </View>
      <AmountField label="Amount in rupees" autoFocus={!expense} {...form.bind("amount")} />
      <Field label="Title" placeholder="Groceries" {...form.bind("title")} />
      <View style={{ gap: 8 }}>
        <Choices
          label="Category" options={picks} value={picks.find((name) => name.toLowerCase() === typedCategory)}
          onChange={(name) => form.change("category", name)} look={(name) => ({ dot: categoryLook(name).color })}
        />
        <Field label="Category" hideLabel placeholder="Or type your own" {...form.bind("category")} />
      </View>
      <Choices
        label="Payment" options={PAYMENT_METHODS} value={form.values.paymentMethod} look={(name) => ({ icon: PAYMENT_ICONS[name] })}
        error={form.bind("paymentMethod").error} onChange={(name) => form.change("paymentMethod", name)}
      />
      <DateField label="Date" value={form.values.date} error={form.bind("date").error} onChange={(date) => form.change("date", date)} />
      <FormProblem message={form.problem} />
    </Page>
  );
}
