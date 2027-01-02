"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

export type AntlersTheme = "light" | "dark";

export const ANTLERS_THEME_STORAGE_KEY = "antlers_theme";

export type ThemeTransitionOrigin =
  | { x: number; y: number }
  | HTMLElement
  | null
  | undefined;

interface ThemeContextValue {
  theme: AntlersTheme;
  setTheme: (next: AntlersTheme, origin?: ThemeTransitionOrigin) => void;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
  mounted: boolean;
}

interface ViewTransitionHandle {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (cb: () => void) => ViewTransitionHandle;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeToDocument(theme: AntlersTheme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#120f0d" : "#F2E9DC");
  }
}

function resolveOriginPoint(origin?: ThemeTransitionOrigin): { x: number; y: number } {
  if (origin && typeof window !== "undefined") {
    if ("getBoundingClientRect" in origin) {
      const rect = origin.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        return {
          x: Math.round(rect.left + rect.width / 2),
          y: Math.round(rect.top + rect.height / 2),
        };
      }
    } else if (typeof origin.x === "number" && typeof origin.y === "number") {
      return { x: Math.round(origin.x), y: Math.round(origin.y) };
    }
  }
  if (typeof window !== "undefined") {
    return {
      x: Math.round(window.innerWidth / 2),
      y: Math.round(window.innerHeight / 2),
    };
  }
  return { x: 0, y: 0 };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AntlersTheme>("light");
  const [mounted, setMounted] = useState(false);
  const [fallbackVeil, setFallbackVeil] = useState<{
    id: number;
    toTheme: AntlersTheme;
  } | null>(null);

  const themeRef = useRef<AntlersTheme>("light");
  const activeTransitionRef = useRef<ViewTransitionHandle | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const current: AntlersTheme =
      document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    themeRef.current = current;
    setThemeState(current);
    setMounted(true);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = (e: MediaQueryListEvent) => {
      try {
        const stored = window.localStorage.getItem(ANTLERS_THEME_STORAGE_KEY);
        if (stored === "light" || stored === "dark") return;
      } catch {
        // Ignore restricted storage
      }
      const next: AntlersTheme = e.matches ? "dark" : "light";
      themeRef.current = next;
      applyThemeToDocument(next);
      setThemeState(next);
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => {
      mediaQuery.removeEventListener("change", handleSystemChange);
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      delete document.documentElement.dataset.themeTransitioning;
    };
  }, []);

  const commitTheme = useCallback((next: AntlersTheme) => {
    themeRef.current = next;
    applyThemeToDocument(next);
    setThemeState(next);
    try {
      window.localStorage.setItem(ANTLERS_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in private/restricted contexts
    }
  }, []);

  const transitionToTheme = useCallback(
    (next: AntlersTheme, origin?: ThemeTransitionOrigin) => {
      if (next === themeRef.current) return;

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Reduced motion: switch instantaneously with zero animation distraction
      if (prefersReducedMotion || typeof document === "undefined") {
        commitTheme(next);
        return;
      }

      const doc = document as DocumentWithViewTransition;

      // Primary path: View Transitions API circular radial reveal from toggle origin
      if (typeof doc.startViewTransition === "function") {
        // Safely skip any in-flight transition during rapid repeated toggling
        try {
          activeTransitionRef.current?.skipTransition?.();
        } catch {
          // Ignore skip errors if already finished
        }

        const { x, y } = resolveOriginPoint(origin);
        const maxRadius = Math.ceil(
          Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
          )
        );

        const root = document.documentElement;
        root.style.setProperty("--theme-origin-x", `${x}px`);
        root.style.setProperty("--theme-origin-y", `${y}px`);
        root.style.setProperty("--theme-radius", `${maxRadius}px`);
        root.dataset.themeTransitioning = "true";

        try {
          const transition = doc.startViewTransition(() => {
            flushSync(() => {
              commitTheme(next);
            });
          });
          activeTransitionRef.current = transition;

          transition.finished
            .catch(() => undefined)
            .finally(() => {
              if (activeTransitionRef.current === transition) {
                activeTransitionRef.current = null;
                delete root.dataset.themeTransitioning;
              }
            });
          return;
        } catch {
          delete root.dataset.themeTransitioning;
          // Fall through to graceful opacity fallback below
        }
      }

      // Graceful opacity-based fallback for browsers without View Transitions API
      commitTheme(next);
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      setFallbackVeil({ id: Date.now(), toTheme: next });
      fallbackTimerRef.current = window.setTimeout(() => {
        setFallbackVeil(null);
        fallbackTimerRef.current = null;
      }, 360);
    },
    [commitTheme]
  );

  const setTheme = useCallback(
    (next: AntlersTheme, origin?: ThemeTransitionOrigin) => {
      transitionToTheme(next, origin);
    },
    [transitionToTheme]
  );

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const next: AntlersTheme = themeRef.current === "dark" ? "light" : "dark";
      transitionToTheme(next, origin);
    },
    [transitionToTheme]
  );

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, mounted }),
    [theme, setTheme, toggleTheme, mounted]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
      {fallbackVeil ? (
        <div
          key={fallbackVeil.id}
          aria-hidden="true"
          className={`antlers-theme-veil pointer-events-none fixed inset-0 z-[200] ${
            fallbackVeil.toTheme === "dark"
              ? "bg-[#2B211C]/35"
              : "bg-[#F2E9DC]/45"
          }`}
        />
      ) : null}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
