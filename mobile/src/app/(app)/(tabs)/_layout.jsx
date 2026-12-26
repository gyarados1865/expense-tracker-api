import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../../components/Icon";
import { useAdmin } from "../../../lib/admin";
import { fonts, useTheme } from "../../../lib/theme";

const tab = (title, icon) => ({
  title,
  tabBarIcon: ({ color }) => <Icon name={icon} size={22} color={color} />,
});

export default function TabsLayout() {
  const { colors } = useTheme();
  const { isAdmin } = useAdmin();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.text3,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
        tabBarStyle: {
          height: 60 + insets.bottom, paddingTop: 4, paddingBottom: insets.bottom + 4,
          backgroundColor: colors.surface, borderTopColor: colors.line,
        },
        sceneStyle: { backgroundColor: colors.page },
      }}
    >
      <Tabs.Screen name="index" options={tab("Book", "book")} />
      <Tabs.Screen name="trends" options={tab("Trends", "trends")} />
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="admin" options={tab("Admin", "shield")} />
      </Tabs.Protected>
      <Tabs.Screen name="account" options={tab("Account", "user")} />
    </Tabs>
  );
}
