"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type AntlersTheme = "light" | "dark";

export const ANTLERS_THEME_STORAGE_KEY = "antlers_theme";

interface ThemeContextValue {
  theme: AntlersTheme;
  setTheme: (next: AntlersTheme) => void;
  toggleTheme: () => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeToDocument(theme: AntlersTheme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#120f0d" : "#F8F8F2");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AntlersTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Sync with the attribute already applied by the blocking head script
    const current =
      document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setThemeState(current);
    setMounted(true);

    // Follow OS preference changes ONLY when the user has not explicitly saved a preference
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = (e: MediaQueryListEvent) => {
      try {
        const stored = window.localStorage.getItem(ANTLERS_THEME_STORAGE_KEY);
        if (stored === "light" || stored === "dark") return;
      } catch {
        // Ignore restricted storage
      }
      const next: AntlersTheme = e.matches ? "dark" : "light";
      applyThemeToDocument(next);
      setThemeState(next);
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => mediaQuery.removeEventListener("change", handleSystemChange);
  }, []);

  const setTheme = useCallback((next: AntlersTheme) => {
    applyThemeToDocument(next);
    setThemeState(next);
    try {
      window.localStorage.setItem(ANTLERS_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in private/restricted contexts
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: AntlersTheme = prev === "dark" ? "light" : "dark";
      applyThemeToDocument(next);
      try {
        window.localStorage.setItem(ANTLERS_THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, mounted }),
    [theme, setTheme, toggleTheme, mounted]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
