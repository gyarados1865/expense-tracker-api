import { Stack } from "expo-router";
import { BookProvider } from "../../lib/book";
import { useTheme } from "../../lib/theme";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <BookProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="entry" options={{ presentation: "modal" }} />
      </Stack>
    </BookProvider>
  );
}
