"use client";

import { useSyncExternalStore } from "react";

/** The same key the builder and the galleries use, so light or dark carries over everywhere in the Studio. */
const KEY = "rz_builder_theme";
const EVENT = "rz-studio-theme";

export type StudioTheme = "light" | "dark";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function read(): StudioTheme {
  try {
    return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** The Studio's light or dark mode, and a switch for it. */
export function useStudioTheme(): [StudioTheme, () => void] {
  const theme = useSyncExternalStore(subscribe, read, (): StudioTheme => "light");
  const toggle = () => {
    try {
      window.localStorage.setItem(KEY, theme === "dark" ? "light" : "dark");
    } catch {
      // The choice just won't be remembered.
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [theme, toggle];
}
