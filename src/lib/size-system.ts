"use client";

import { useSyncExternalStore } from "react";
import { kindOf, type SizeChart, type SizeKind, type SizeSystem } from "@/lib/sizes";

/* ---------------------- each person's chosen system ----------------------- */

const STORE_KEY = "rz_size_system";
type Prefs = Record<SizeKind, SizeSystem>;
const DEFAULTS: Prefs = { shoes: "ng", clothing: "ng" };
const listeners = new Set<() => void>();
let cached: Prefs | null = null;

function read(): Prefs {
  if (cached) return cached;
  try {
    cached = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Partial<Prefs>) };
  } catch {
    cached = DEFAULTS;
  }
  return cached;
}

/** How this person likes sizes shown (remembered on this device). Nigerian sizing until they change it. */
export function useSizeSystem(chart: SizeChart): [SizeSystem, (s: SizeSystem) => void] {
  const kind = kindOf(chart);
  const prefs = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => DEFAULTS,
  );
  const set = (system: SizeSystem) => {
    cached = { ...read(), [kind]: system };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(cached));
    } catch {
      /* private mode: still works for this visit */
    }
    listeners.forEach((l) => l());
  };
  return [prefs[kind], set];
}
