"use client";

import { useSyncExternalStore } from "react";

/** Which optional parts are on, for components in the browser (asked once per visit). */
type Features = { photoSearch?: boolean; photoFill?: boolean; aiWriting?: boolean; verification?: boolean; feed?: boolean; siteFill?: boolean; loadingScreen?: boolean };

const NONE: Features = {};
let features: Features = NONE;
let started = false;
const listeners = new Set<() => void>();

function load() {
  if (started) return;
  started = true;
  fetch("/api/features", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : {}))
    .then((f: Features) => {
      features = f;
      listeners.forEach((l) => l());
    })
    .catch(() => undefined);
}

export function useFeature(name: keyof Features): boolean {
  const f = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      load();
      return () => listeners.delete(l);
    },
    () => features,
    () => NONE,
  );
  return f[name] === true;
}
