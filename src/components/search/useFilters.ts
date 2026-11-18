"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { FILTER_KEYS, parseSpecFilters, toQueryString, type SearchFilters, type SpecFilters } from "@/lib/search-params";
import { cleanSpecs } from "@/lib/mock/category-fields";

/**
 * Read the current filters from the URL and update them (instantly, without scrolling to the top).
 * `specs` are the category's own details (Type, Shoe size, Storage…).
 */
export function useFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const current = useMemo(() => {
    const out: SearchFilters = {};
    for (const key of FILTER_KEYS) {
      const v = params.get(key);
      if (v) out[key] = v;
    }
    return out;
  }, [params]);

  const specs = useMemo(() => parseSpecFilters(params), [params]);

  const go = useCallback(
    (filters: SearchFilters, nextSpecs: SpecFilters) => router.push(`${pathname}${toQueryString(filters, nextSpecs)}`, { scroll: false }),
    [pathname, router],
  );

  const update = useCallback(
    (patch: Partial<SearchFilters>) => {
      const next: SearchFilters = { ...current, ...patch };
      const categoryChanged = "category" in patch && patch.category !== current.category;
      // A new category means the old brand, condition and details may not apply any more.
      if (categoryChanged && !("brand" in patch)) delete next.brand;
      go(next, categoryChanged ? {} : specs);
    },
    [current, specs, go],
  );

  /** Set or clear one detail. Details that depend on it (shoe size on Type) are cleared when they stop applying. */
  const updateSpec = useCallback(
    (key: string, value: string | undefined) => {
      const raw = { ...specs, [key]: value ?? "" };
      const kept = current.category ? cleanSpecs(current.category, raw) : {};
      // cleanSpecs keeps only details shown in the sell form; filters use the same rules.
      go(current, kept);
    },
    [current, specs, go],
  );

  const clearAll = useCallback(() => go({ q: current.q }, {}), [current.q, go]);

  const activeCount = FILTER_KEYS.filter((k) => k !== "q" && k !== "sort" && current[k]).length + Object.keys(specs).length;

  return { current, specs, update, updateSpec, clearAll, activeCount };
}
