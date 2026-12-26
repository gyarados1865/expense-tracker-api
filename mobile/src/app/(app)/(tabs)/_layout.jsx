import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../../components/Icon";
import { fonts, useTheme } from "../../../lib/theme";

const tab = (title, icon) => ({
  title,
  tabBarIcon: ({ color }) => <Icon name={icon} size={22} color={color} />,
});

export default function TabsLayout() {
  const { colors } = useTheme();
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
      <Tabs.Screen name="account" options={tab("Account", "user")} />
    </Tabs>
  );
}
