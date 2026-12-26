import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { authClient } from "../lib/auth-client";
import { useTheme } from "../lib/theme";
import { Logo } from "./Logo";
import { IconButton, Round, Text } from "./ui";

export function ThemeButton(props) {
  const { name, choose } = useTheme();
  return (
    <IconButton
      name={name === "dark" ? "moon" : "sun"} label={name === "dark" ? "Use the light theme" : "Use the dark theme"}
      onPress={() => choose(name === "dark" ? "light" : "dark")} {...props}
    />
  );
}

/** The first letter of a name in a dark circle. */
export function Initial({ name, size = 44, back, color }) {
  const { colors } = useTheme();
  return (
    <Round size={size} back={back || colors.solid}>
      <Text medium={size < 60} light={size >= 60} size={size * 0.4} tone="onSolid" style={color ? { color } : null}>{(name || "?").trim().charAt(0).toUpperCase()}</Text>
    </Round>
  );
}

export function TopBar() {
  const { data: session } = authClient.useSession();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 }}>
      <View style={{ flex: 1 }}><Logo /></View>
      <ThemeButton />
      <Pressable
        accessibilityRole="button" accessibilityLabel="Your account" onPress={() => router.navigate("/account")}
        style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }] })}
      >
        <Initial name={session?.user.name || session?.user.email} />
      </Pressable>
    </View>
  );
}
