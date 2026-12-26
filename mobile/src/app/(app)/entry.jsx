import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { DateField } from "../../components/DateField";
import { Button, Choices, Field, FormProblem, IconButton, Page, Text } from "../../components/ui";
import { useBook } from "../../lib/book";
import { formatMoney, parseIsoDate, roundMoney, toIsoDate } from "../../lib/format";
import { PAYMENT_METHODS } from "../../lib/rules";
import { useForm } from "../../lib/use-form";

const parseAmount = (text) => (/^\s*\d[\d,]*(\.\d+)?\s*$|^\s*\.\d+\s*$/.test(text) ? Number(text.replace(/,/g, "")) : NaN);

function checkAmount(text) {
  if (!text.trim()) return "Enter an amount";
  const amount = parseAmount(text);
  if (!Number.isFinite(amount)) return "Enter a number like 1200 or 99.50";
  if (roundMoney(amount) < 0.01) return "Amount must be more than zero";
  return amount > 999999999999 ? "Amount is too large" : null;
}

function checkText(label, limit) {
  return (text) => {
    if (!text.trim()) return `Enter a ${label}`;
    return text.trim().length > limit ? `Use at most ${limit} characters` : null;
  };
}

function confirmDelete(expense, onConfirm) {
  const title = `Delete ${expense.title}`;
  const text = `This removes ${formatMoney(expense.amount)}. It can't be undone.`;
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n${text}`)) onConfirm();
    return;
  }
  Alert.alert(title, text, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: onConfirm }]);
}

export default function Entry() {
  const { id } = useLocalSearchParams();
  const { expenses, categories, save, remove } = useBook();
  const [expense] = useState(() => expenses?.find((item) => item.id === id));
  const [isDeleting, setDeleting] = useState(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const form = useForm({
    initial: expense
      ? { ...expense, amount: String(expense.amount) }
      : { title: "", amount: "", category: "", paymentMethod: "", date: toIsoDate(new Date()) },
    checks: {
      title: checkText("title", 200),
      amount: checkAmount,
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
      close();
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

  return (
    <Page top={Platform.OS !== "ios"}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text size={24} medium accessibilityRole="header">{expense ? "Edit expense" : "Add expense"}</Text>
        <IconButton name="close" label="Close" onPress={close} />
      </View>
      <Field label="Title" placeholder="Groceries" autoFocus={!expense} {...form.bind("title")} />
      <Field label="Amount in rupees" placeholder="0" inputMode="decimal" {...form.bind("amount")} />
      <DateField label="Date" value={form.values.date} error={form.bind("date").error} onChange={(date) => form.change("date", date)} />
      <Field label="Category" placeholder="Food" {...form.bind("category")} />
      <Choices options={categories.slice(0, 8)} value={form.values.category} onChange={(name) => form.change("category", name)} />
      <Choices
        label="Payment" options={PAYMENT_METHODS} value={form.values.paymentMethod}
        error={form.bind("paymentMethod").error} onChange={(name) => form.change("paymentMethod", name)}
      />
      <FormProblem message={form.problem} />
      <Button kind="primary" label={expense ? "Save changes" : "Add expense"} busy={form.busy} disabled={isDeleting} onPress={() => form.submit()} />
      {expense ? <Button kind="danger" label="Delete expense" busy={isDeleting} disabled={form.busy} onPress={() => confirmDelete(expense, handleDelete)} /> : null}
    </Page>
  );
}
