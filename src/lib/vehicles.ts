"use client";

import { useEffect, useState } from "react";

export type VehicleLists = Record<string, { name: string; children: string[] }[]>;
/** A vehicle a part fits. Years are strings so the form can leave them empty. */
export type Fit = { make: string; model: string; from: string; to: string };
export const emptyFit: Fit = { make: "", model: "", from: "", to: "" };

let cached: Promise<VehicleLists> | null = null;

export function useVehicleLists(enabled = true): VehicleLists {
  const [lists, setLists] = useState<VehicleLists>({});
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    cached ??= fetch("/api/vehicles/lists", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b: { data: VehicleLists }) => b.data);
    cached.then((l) => live && setLists(l)).catch(() => {
      cached = null; // try again next time; typing still works meanwhile
    });
    return () => {
      live = false;
    };
  }, [enabled]);
  return lists;
}

/** The names to offer for a field: list "car" gives makes; "car:make" gives the models of the chosen make. */
export function namesFor(lists: VehicleLists, list: string, specs: Record<string, string>): string[] {
  const [key, parent] = list.split(":");
  const items = lists[key] ?? [];
  if (!parent) return items.map((i) => i.name);
  return items.find((i) => i.name === specs[parent])?.children ?? [];
}

/** The vehicle lists a part can be said to fit. */
export function fitMakes(lists: VehicleLists): { name: string; children: string[] }[] {
  const all = new Map<string, Set<string>>();
  for (const key of ["car", "bus", "motorcycle", "keke", "truck"]) {
    for (const item of lists[key] ?? []) {
      const models = all.get(item.name) ?? new Set<string>();
      item.children.forEach((c) => models.add(c));
      all.set(item.name, models);
    }
  }
  return [...all].map(([name, models]) => ({ name, children: [...models] })).sort((a, b) => a.name.localeCompare(b.name));
}
