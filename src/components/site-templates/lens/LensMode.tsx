"use client";

import { useEffect, useState } from "react";
import type { LensMode as Mode } from "./theme";

/** The visitor's own light or dark switch. It starts on what the owner chose and is remembered on their device. */
export function LensMode({ site, start, light, dark }: { site: string; start: Mode; light: Record<string, string>; dark: Record<string, string> }) {
  const [mode, setMode] = useState<Mode>(start);
  const key = `lens-mode:${site}`;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved === "light" || saved === "dark") setMode(saved);
    } catch {
      /* no storage: the owner's choice stays */
    }
  }, [key]);

  const ref = (el: HTMLButtonElement | null) => {
    const root = el?.closest<HTMLElement>(".ln-root");
    if (!root) return;
    Object.entries(mode === "dark" ? dark : light).forEach(([name, value]) => root.style.setProperty(name, value));
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        const next: Mode = mode === "dark" ? "light" : "dark";
        setMode(next);
        try {
          window.localStorage.setItem(key, next);
        } catch {
          /* no storage: it lasts until the page is left */
        }
      }}
      aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border bg-transparent"
      style={{ borderColor: "var(--an-line)", color: "var(--an-tx)" }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={mode === "dark" ? "M12 4V2M12 22v-2M4 12H2M22 12h-2M6 6 4.5 4.5M19.5 19.5 18 18M6 18l-1.5 1.5M19.5 4.5 18 6M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" : "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"} />
      </svg>
    </button>
  );
}
