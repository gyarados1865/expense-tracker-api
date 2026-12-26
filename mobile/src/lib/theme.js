import { createContext, useContext, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { getItem, setItem } from "./storage";

// Lime, ink and white, taken from the wallet in the logo. Lime is only ever a
// surface with ink on it. Solid means spent and striped means left, everywhere.
export const LIME = "#cef62e";
export const INK = "#111214";
export const GO = "#30e48d";
export const RADIUS = { panel: 28, card: 28, inner: 16 };

const palettes = {
  light: {
    page: "#f0f0ee", surface: "#ffffff", raised: "#efefec",
    line: "rgba(17, 18, 20, 0.09)", lineStrong: "rgba(17, 18, 20, 0.16)",
    text: "#111214", text2: "#54565a", text3: "#696b70",
    lead: "#111214", stripe: "rgba(17, 18, 20, 0.42)", stripeBack: "#ededea", slice: "#d9d9d5",
    solid: "#111214", onSolid: "#ffffff", wash: "#f3fbcb", danger: "#c4231f", dangerText: "#b91c1c",
    dock: "#111214", dockText: "#c9cbce", shadow: "0px 12px 32px rgba(17, 18, 20, 0.2)",
    logo: { body: "#111214", clasp: "#cef62e", expense: "#111214", tracker: "#111214" },
  },
  dark: {
    page: "#0b0b0c", surface: "#191a1b", raised: "#27282a",
    line: "rgba(240, 240, 238, 0.09)", lineStrong: "rgba(240, 240, 238, 0.17)",
    text: "#f4f4f2", text2: "#b0b2b5", text3: "#93959a",
    lead: "#cef62e", stripe: "rgba(244, 244, 242, 0.42)", stripeBack: "#27282a", slice: "#38393c",
    solid: "#f4f4f2", onSolid: "#111214", wash: "#2b3112", danger: "#d43a36", dangerText: "#ff8c88",
    dock: "#2f3134", dockText: "#c9cbce", shadow: "0px 12px 32px rgba(0, 0, 0, 0.5)",
    logo: { body: "#cef62e", clasp: null, expense: "#ffffff", tracker: "#cef62e" },
  },
};

/** Lime keeps ink on it in both themes. */
const onLime = {
  surface: "transparent", raised: "rgba(17, 18, 20, 0.09)", control: "rgba(17, 18, 20, 0.09)",
  line: "rgba(17, 18, 20, 0.14)", lineStrong: "rgba(17, 18, 20, 0.28)",
  text: "#111214", text2: "rgba(17, 18, 20, 0.8)", text3: "rgba(17, 18, 20, 0.72)",
  lead: "#111214", stripe: "rgba(17, 18, 20, 0.55)", stripeBack: "rgba(255, 255, 255, 0.55)",
  solid: "#111214", onSolid: "#ffffff",
  logo: { body: "#111214", clasp: null, expense: "#111214", tracker: "#111214" },
};

export const fonts = { light: "Geist_300Light", regular: "Geist_400Regular", medium: "Geist_500Medium" };

const STORAGE_KEY = "theme";
const ThemeContext = createContext(null);

function savedChoice() {
  try {
    const saved = getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [choice, setChoice] = useState(savedChoice);
  const name = choice === "system" ? (system === "dark" ? "dark" : "light") : choice;

  const value = useMemo(() => {
    function choose(next) {
      setChoice(next);
      try {
        setItem(STORAGE_KEY, next);
      } catch {
        // The choice still lasts until the app is closed.
      }
    }
    // Buttons and fields are drawn in `control`, which stands out from what is behind them.
    return { name, colors: { ...palettes[name], control: palettes[name].surface }, choice, choose };
  }, [name, choice]);

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

/** Gives everything inside the colours that suit what it lies on: "card" or "lime". */
export function Ground({ on, children }) {
  const theme = useContext(ThemeContext);
  const value = useMemo(() => {
    const changes = on === "lime" ? onLime : { control: theme.colors.raised };
    return { ...theme, colors: { ...theme.colors, ...changes } };
  }, [theme, on]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export const useTheme = () => useContext(ThemeContext);
