import { Tabs } from "expo-router";
import { Dock } from "../../../components/Dock";
import { useAdmin } from "../../../lib/admin";
import { useTheme } from "../../../lib/theme";

export default function TabsLayout() {
  const { colors } = useTheme();
  const { isAdmin } = useAdmin();
  return (
    <Tabs tabBar={(props) => <Dock {...props} />} screenOptions={{ headerShown: false, animation: "fade", sceneStyle: { backgroundColor: colors.page } }}>
      <Tabs.Screen name="index" options={{ title: "Home", icon: "house" }} />
      <Tabs.Screen name="trends" options={{ title: "Trends", icon: "bars" }} />
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="admin" options={{ title: "Admin", icon: "shield" }} />
      </Tabs.Protected>
      <Tabs.Screen name="account" options={{ title: "Account", icon: "user" }} />
    </Tabs>
  );
}
