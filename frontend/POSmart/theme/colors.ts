import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export const THEME_COLOR_KEY = "posmart_theme_accent";

const baseLightTheme = {
  background: "#F7F7F8", // app background
  surface: "#FFFFFF", // cards / main panes
  text: "#0B0B0C", // primary text
  subtext: "#3A3A3A",
  border: "#E5E7EB", // soft border
  brand: "#0D6EFD", // primary accent
  brandText: "#0B0B0C",
  brandTextButton: "white",
  danger: "#B00020",
  muted: "#F2F4F7", // subtle fills (for active/hover)
};

export type ThemeColors = typeof baseLightTheme;

// Backward-compatible export for existing static imports.
export const light: ThemeColors = { ...baseLightTheme };

type ThemeContextValue = {
  colors: ThemeColors;
  accentColor: string;
  setAccentColor: (color: string) => void;
  saveAccentColor: (color: string) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [accentColor, setAccentColorState] = useState(baseLightTheme.brand);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedAccent = await AsyncStorage.getItem(THEME_COLOR_KEY);
        if (savedAccent) {
          setAccentColorState(savedAccent);
        }
      } finally {
        setReady(true);
      }
    };

    loadTheme();
  }, []);

  useEffect(() => {
    // Keep legacy static import paths aligned as screens migrate to useTheme.
    light.brand = accentColor;
  }, [accentColor]);

  const setAccentColor = useCallback((color: string) => {
    setAccentColorState(color);
  }, []);

  const saveAccentColor = useCallback(async (color: string) => {
    setAccentColorState(color);
    await AsyncStorage.setItem(THEME_COLOR_KEY, color);
  }, []);

  const colors = useMemo(
    () => ({
      ...baseLightTheme,
      brand: accentColor,
    }),
    [accentColor]
  );

  const value = useMemo(
    () => ({
      colors,
      accentColor,
      setAccentColor,
      saveAccentColor,
    }),
    [colors, accentColor, setAccentColor, saveAccentColor]
  );

  if (!ready) {
    return null;
  }

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): ThemeColors {
  const context = useContext(ThemeContext);
  return context?.colors ?? light;
}

export function useThemeController() {
  const context = useContext(ThemeContext);

  if (!context) {
    return {
      accentColor: light.brand,
      setAccentColor: () => undefined,
      saveAccentColor: async () => undefined,
    };
  }

  return {
    accentColor: context.accentColor,
    setAccentColor: context.setAccentColor,
    saveAccentColor: context.saveAccentColor,
  };
}
