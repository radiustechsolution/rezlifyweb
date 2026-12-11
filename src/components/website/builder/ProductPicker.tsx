"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchProducts, type SiteProduct } from "@/lib/site-products";
import { cn } from "@/lib/utils";

type Filter = { by: "all" | "categories" | "picked"; categories: string[]; picked: number[] };

function read(content: Record<string, unknown>): Filter {
  const f = content.filter as Partial<Filter> | undefined;
  const by = f?.by === "categories" || f?.by === "picked" ? f.by : "all";
  return {
    by,
    categories: Array.isArray(f?.categories) ? f.categories.filter((n): n is string => typeof n === "string") : [],
    picked: Array.isArray(f?.picked) ? f.picked.filter((n): n is number => typeof n === "number") : [],
  };
}

/** Which products one Products section shows: all of them, whole categories, or products picked one by one. */
export function ProductPicker({ content, busy, onSave }: { content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const [products, setProducts] = useState<SiteProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  const f = read(content);

  useEffect(() => {
    let live = true;
    fetchProducts().then((r) => live && setProducts(r.data)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products ?? []) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [products]);

  const save = (next: Partial<Filter>) => {
    const merged = { ...f, ...next };
    const rest = { ...content };
    if (merged.by === "all") delete rest.filter;
    else rest.filter = { by: merged.by, categories: merged.categories, picked: merged.picked };
    return onSave(rest);
  };
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const modes: { key: Filter["by"]; label: string; hint: string }[] = [
    { key: "all", label: "All my products", hint: "Everything you have added." },
    { key: "categories", label: "Some categories", hint: "New products in those categories join it on their own." },
    { key: "picked", label: "Products I pick", hint: "Only the ones you tick, in the order you tick them." },
  ];

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        {modes.map((m) => (
          <label key={m.key} className="flex items-start gap-2.5 text-[13px]">
            <input type="radio" name="product-source" className="mt-0.5 size-4" checked={f.by === m.key} disabled={busy} onChange={() => void save({ by: m.key })} />
            <span>
              <span className="font-semibold">{m.label}</span>
              <span className="block text-muted">{m.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {f.by !== "all" && failed && <p role="alert" className="m-0 text-[13px] text-red-600">Your products could not be loaded. Close this and open it again.</p>}
      {f.by !== "all" && !failed && products === null && <p className="m-0 text-[13px] text-muted">Loading your products…</p>}
      {f.by !== "all" && products && products.length === 0 && <p className="m-0 text-[13px] text-muted">You have not added any products yet. Add some under Products, then come back.</p>}

      {f.by === "categories" && products && categories.length === 0 && products.length > 0 && (
        <p className="m-0 text-[13px] text-muted">None of your products has a category yet. Give them one on the product&apos;s page.</p>
      )}
      {f.by === "categories" && categories.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {categories.map(([name, n]) => {
            const on = f.categories.includes(name);
            return (
              <li key={name}>
                <button type="button" aria-pressed={on} disabled={busy} onClick={() => void save({ categories: toggle(f.categories, name) })} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-[13px] font-semibold", on ? "border-brand-500 bg-brand-500 text-white" : "border-line-strong bg-white hover:border-ink/40")}>
                  {name} <span className="opacity-70">{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {f.by === "picked" && products && products.length > 0 && (
        <div>
          <p className="m-0 mb-1.5 text-[12px] text-muted">{f.picked.length} picked</p>
          <ul className="m-0 max-h-72 list-none space-y-1 overflow-y-auto p-0">
            {products.map((p) => {
              const on = f.picked.includes(p.id);
              return (
                <li key={p.id}>
                  <label className={cn("flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px]", on ? "border-brand-500 bg-brand-50" : "border-line")}>
                    <input type="checkbox" className="size-4" checked={on} disabled={busy} onChange={() => void save({ picked: toggle(f.picked, p.id) })} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.photos[0] ? <img src={p.photos[0].url} alt="" className="size-9 shrink-0 rounded-[8px] object-cover" /> : <span className="size-9 shrink-0 rounded-[8px] bg-sand" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-[12px] text-muted">{p.category ?? "No category"}{!p.isVisible ? " · hidden" : ""}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
