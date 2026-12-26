import { Stack } from "expo-router";
import { AdminProvider, useAdmin } from "../../lib/admin";
import { BookProvider } from "../../lib/book";
import { useTheme } from "../../lib/theme";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function AppLayout() {
  return (
    <BookProvider>
      <AdminProvider>
        <Screens />
      </AdminProvider>
    </BookProvider>
  );
}

function Screens() {
  const { colors } = useTheme();
  const { isAdmin } = useAdmin();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="entry" options={{ presentation: "modal" }} />
      <Stack.Screen name="budget" options={{ presentation: "modal" }} />
      <Stack.Protected guard={isAdmin}>
        <Stack.Screen name="users" />
        <Stack.Screen name="user" options={{ presentation: "modal" }} />
      </Stack.Protected>
    </Stack>
  );
}
