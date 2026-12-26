import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ground, LIME, RADIUS } from "../lib/theme";
import { Logo } from "./Logo";
import { Rise } from "./Rise";
import { ThemeButton } from "./TopBar";
import { Page, PAGE_WIDTH, Picture, Text } from "./ui";
import { Wallet } from "./Wallet";

const HEADLINE = "See where every rupee goes";

/** The top of the page is lime up to the edge of the screen, with a picture for the step. */
function Panel({ headline, picture }) {
  const insets = useSafeAreaInsets();
  return (
    <Ground on="lime">
      <StatusBar style="dark" />
      <View style={{ paddingTop: insets.top + 12, paddingBottom: 28, borderBottomLeftRadius: RADIUS.panel, borderBottomRightRadius: RADIUS.panel, backgroundColor: LIME, overflow: "hidden" }}>
        <View style={{ width: "100%", maxWidth: PAGE_WIDTH, alignSelf: "center", paddingHorizontal: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Logo />
            <ThemeButton kind="solid" />
          </View>
          <View style={{ minHeight: 132, marginTop: 20, paddingRight: 156, justifyContent: "center" }}>
            <Text light size={32} style={{ letterSpacing: -1.3 }}>{headline}</Text>
          </View>
          <View style={{ position: "absolute", right: 8, bottom: -16 }}>
            {picture === "wallet" ? <Wallet size={164} swingKey="start" coinKey={1} /> : <Rise from={48} duration={720} style={{ marginRight: 16 }}><Picture name={picture} height={136} /></Rise>}
          </View>
        </View>
      </View>
    </Ground>
  );
}

/** picture: "wallet", "envelope" or "padlock" */
export function SignInPage({ title, intro, picture = "wallet", headline = HEADLINE, children }) {
  return (
    <Page top={false} header={<Panel headline={headline} picture={picture} />}>
      <Rise style={{ gap: 16 }}>
        <View style={{ gap: 4 }}>
          <Text size={32} accessibilityRole="header">{title}</Text>
          {intro ? <Text tone="text2">{intro}</Text> : null}
        </View>
        {children}
      </Rise>
    </Page>
  );
}
