import { Alert, Platform } from "react-native";
import { formatMoney } from "./format";

/** Asks before doing something. `action` is the text on the button that does it. */
export function confirm({ title, text, action, destructive }, onConfirm) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n${text}`)) onConfirm();
    return;
  }
  Alert.alert(title, text, [
    { text: "Cancel", style: "cancel" },
    { text: action, style: destructive ? "destructive" : "default", onPress: onConfirm },
  ]);
}

export function confirmDelete(expense, onConfirm) {
  confirm({
    title: `Delete ${expense.title}`,
    text: `This removes ${formatMoney(expense.amount)}. It can't be undone.`,
    action: "Delete",
    destructive: true,
  }, onConfirm);
}
