"use client";

import { useSyncExternalStore } from "react";

/** Build or Plan first, as picked under the box. Kept for this tab, so it survives signing in. */
const KEY = "rzai_plan";
const listeners = new Set<() => void>();
let chosen: boolean | null = null;

export function planFirst(): boolean {
  if (chosen === null) {
    try {
      chosen = sessionStorage.getItem(KEY) === "1";
    } catch {
      chosen = false;
    }
  }
  return chosen;
}

export function setPlanFirst(on: boolean) {
  chosen = on;
  try {
    sessionStorage.setItem(KEY, on ? "1" : "");
  } catch {
    // It still holds until the page is left.
  }
  listeners.forEach((l) => l());
}

/** What to add to a request. */
export const planBody = () => (planFirst() ? { plan: true } : {});

export function usePlanFirst(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    planFirst,
    () => false,
  );
}
