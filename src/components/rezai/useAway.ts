"use client";

import { useEffect, useRef } from "react";

/** While `open`, a click outside the returned box, or Escape, closes it. */
export function useAway<T extends HTMLElement>(open: boolean, close: () => void) {
  const box = useRef<T>(null);
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) latest.current();
    };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", away);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", away);
    };
  }, [open]);
  return box;
}
