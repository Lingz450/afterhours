import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
export const THEME_KEY = "afterhours-theme";
const CHANGE = "afterhours-theme-change";
const META_COLOR: Record<Theme, string> = { dark: "#242225", light: "#ffffff" };

/** The theme on the page right now. Dark is the default. */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/** Switches the theme, remembers the choice, and tells the browser's chrome. */
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", META_COLOR[theme]);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked. The choice still applies for this visit.
  }
  window.dispatchEvent(new Event(CHANGE));
}

const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGE, notify);
  return () => window.removeEventListener(CHANGE, notify);
};

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "dark" as Theme);
  return { theme, setTheme, toggle: () => setTheme(theme === "light" ? "dark" : "light") };
}
