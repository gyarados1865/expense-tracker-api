import { createContext, useContext, useState } from "react";
import { useColorScheme } from "react-native";
import { getItem, setItem } from "./storage";

const palettes = {
  light: {
    page: "#f7f7f7", surface: "#ffffff", raised: "#f1f1f2", selected: "#ffffff",
    line: "rgba(23, 23, 23, 0.09)", lineStrong: "rgba(23, 23, 23, 0.18)",
    text: "#171717", text2: "#525255", text3: "#6b6b70",
    bar: "#a3a3a9", accent: "#9b2d20", accentWash: "rgba(155, 45, 32, 0.1)",
    solid: "#171717", onSolid: "#ffffff", danger: "#b91c1c",
  },
  dark: {
    page: "#141415", surface: "#19191b", raised: "#242427", selected: "#3a3a3f",
    line: "rgba(237, 237, 237, 0.09)", lineStrong: "rgba(237, 237, 237, 0.18)",
    text: "#ededed", text2: "#a8a8ad", text3: "#909096",
    bar: "#6f6f77", accent: "#d4604b", accentWash: "rgba(212, 96, 75, 0.16)",
    solid: "#ededed", onSolid: "#171717", danger: "#f0787a",
  },
};

export const fonts = { regular: "IBMPlexSans_400Regular", medium: "IBMPlexSans_500Medium" };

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

  function choose(next) {
    setChoice(next);
    try {
      setItem(STORAGE_KEY, next);
    } catch {
      // The choice still lasts until the app is closed.
    }
  }

  return <ThemeContext value={{ name, colors: palettes[name], choice, choose }}>{children}</ThemeContext>;
}

export const useTheme = () => useContext(ThemeContext);
