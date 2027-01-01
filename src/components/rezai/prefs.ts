import { createContext, useSyncExternalStore } from "react";
import type { RezProfile } from "@/lib/rezai";

/** The person's choices, for the side menu to show and change. Null when there are none to change. */
export const Prefs = createContext<{ profile: RezProfile; change: (c: Partial<RezProfile>) => void } | null>(null);

/** Opens the settings screen from any menu. */
export const OpenSettings = createContext<() => void>(() => {});

const KEY = "rz_ai_theme";

export function rememberTheme(theme: RezProfile["theme"]) {
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // Storage switched off: the choice still comes from the account.
  }
}

/** What this browser last showed, so a dark page does not flash light while loading. */
export function useSavedTheme(): RezProfile["theme"] {
  return useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
      } catch {
        return "light";
      }
    },
    () => "light",
  );
}
