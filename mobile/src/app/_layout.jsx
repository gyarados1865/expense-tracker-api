import { Geist_300Light } from "@expo-google-fonts/geist/300Light";
import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_500Medium } from "@expo-google-fonts/geist/500Medium";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { authClient } from "../lib/auth-client";
import { ThemeProvider, useTheme } from "../lib/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Navigator />
    </ThemeProvider>
  );
}

function Navigator() {
  const { name, colors } = useTheme();
  const { data: session, isPending } = authClient.useSession();
  const [fontsLoaded, fontError] = useFonts({ Geist_300Light, Geist_400Regular, Geist_500Medium });
  // isPending turns true again whenever the session is looked up again. Only the
  // first look-up may hold the screen back, or a half-filled form would be lost.
  const [isChecked, setChecked] = useState(false);
  if (!isChecked && (session || !isPending)) setChecked(true);
  const isReady = Boolean(fontsLoaded || fontError) && isChecked;

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  if (!isReady) return null;
  return (
    <>
      <StatusBar style={name === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
        <Stack.Protected guard={Boolean(session)}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
