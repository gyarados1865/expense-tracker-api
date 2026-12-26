import { Alert, Platform } from "react-native";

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
