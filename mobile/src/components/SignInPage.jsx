import { View } from "react-native";
import { Khata } from "./Khata";
import { Page, Text } from "./ui";

export function SignInPage({ title, intro, bookLabel = "ExpenseTracker", children }) {
  return (
    <Page>
      <View style={{ alignItems: "center", paddingVertical: 16 }}>
        <Khata label={bookLabel} width={184} />
      </View>
      <View style={{ gap: 4 }}>
        <Text size={28} medium accessibilityRole="header">{title}</Text>
        {intro ? <Text tone="text2">{intro}</Text> : null}
      </View>
      {children}
    </Page>
  );
}
