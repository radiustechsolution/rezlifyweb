"use client";

import { useEffect, useRef, useState } from "react";
import { fetchProducts, type ProductList, type SiteProduct } from "@/lib/site-products";
import { cn } from "@/lib/utils";
import { fieldClass } from "./Group";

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
  const f = read(content);
  const [categories, setCategories] = useState<ProductList["categories"] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [rows, setRows] = useState<SiteProduct[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [names, setNames] = useState<Record<number, SiteProduct>>({});
  const ticket = useRef(0);

  // The categories and the total, once.
  useEffect(() => {
    let live = true;
    fetchProducts({ perPage: 1 }).then((r) => { if (live) { setCategories(r.categories); setTotal(r.counts.all); } }).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => { setSearch(typed.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(t);
  }, [typed]);

  // A page of products to choose from (only when picking one by one).
  useEffect(() => {
    if (f.by !== "picked") return;
    const mine = ++ticket.current;
    setLoading(true);
    fetchProducts({ page, perPage: 30, q: search, category, sort: "name" })
      .then((r) => {
        if (mine !== ticket.current) return;
        setRows((cur) => (page === 1 ? r.data : [...cur, ...r.data]));
        setLastPage(r.meta.lastPage);
        setNames((cur) => ({ ...cur, ...Object.fromEntries(r.data.map((p) => [p.id, p])) }));
      })
      .catch(() => mine === ticket.current && setFailed(true))
      .finally(() => mine === ticket.current && setLoading(false));
  }, [f.by, page, search, category]);

  // Names for products already picked (they may not be on the page being shown).
  const missing = f.picked.filter((id) => !names[id]).join(",");
  useEffect(() => {
    if (!missing) return;
    fetchProducts({ ids: missing.split(",").map(Number), perPage: 100 }).then((r) => setNames((cur) => ({ ...cur, ...Object.fromEntries(r.data.map((p) => [p.id, p])) }))).catch(() => undefined);
  }, [missing]);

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
      {f.by !== "all" && !failed && total === null && <p className="m-0 text-[13px] text-muted">Loading your products…</p>}
      {f.by !== "all" && total === 0 && <p className="m-0 text-[13px] text-muted">You have not added any products yet. Add some under Products, then come back.</p>}

      {f.by === "categories" && categories && categories.length === 0 && (total ?? 0) > 0 && (
        <p className="m-0 text-[13px] text-muted">None of your products has a category yet. Give them one on the product&apos;s page.</p>
      )}
      {f.by === "categories" && categories && categories.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {categories.map(({ name, count }) => {
            const on = f.categories.includes(name);
            return (
              <li key={name}>
                <button type="button" aria-pressed={on} disabled={busy} onClick={() => void save({ categories: toggle(f.categories, name) })} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-[13px] font-semibold", on ? "border-brand-500 bg-brand-500/100 text-white" : "border-line-strong bg-card hover:border-ink/40")}>
                  {name} <span className="opacity-70">{count.toLocaleString("en-NG")}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {f.by === "picked" && (total ?? 0) > 0 && (
        <div className="space-y-2">
          {f.picked.length > 0 && (
            <div>
              <p className="m-0 mb-1 flex items-center justify-between text-[12px] text-muted">
                <span>{f.picked.length.toLocaleString("en-NG")} picked</span>
                <button type="button" disabled={busy} className="cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold underline" onClick={() => void save({ picked: [] })}>Clear all</button>
              </p>
              <ul className="m-0 flex max-h-24 list-none flex-wrap gap-1.5 overflow-y-auto p-0">
                {f.picked.map((id) => (
                  <li key={id}>
                    <button type="button" disabled={busy} onClick={() => void save({ picked: f.picked.filter((x) => x !== id) })} aria-label={`Remove ${names[id]?.name ?? "this product"}`} className="max-w-[200px] cursor-pointer truncate rounded-full border border-brand-500 bg-brand-500/10 px-2.5 py-1 text-[12px] font-semibold">
                      {names[id]?.name ?? "…"} ×
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex gap-2">
            <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search your products" aria-label="Search your products" className={cn(fieldClass, "min-w-0 flex-1")} />
            {categories && categories.length > 0 && (
              <select className={cn(fieldClass, "w-36 shrink-0")} aria-label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="">All</option>
                {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            )}
          </div>
          <ul className={cn("m-0 max-h-72 list-none space-y-1 overflow-y-auto p-0", loading && "opacity-60")}>
            {rows.map((p) => {
              const on = f.picked.includes(p.id);
              return (
                <li key={p.id}>
                  <label className={cn("flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px]", on ? "border-brand-500 bg-brand-500/10" : "border-line")}>
                    <input type="checkbox" className="size-4" checked={on} disabled={busy} onChange={() => void save({ picked: toggle(f.picked, p.id) })} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.photos[0] ? <img src={p.photos[0].url} alt="" loading="lazy" className="size-9 shrink-0 rounded-[8px] object-cover" /> : <span className="size-9 shrink-0 rounded-[8px] bg-sand" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-[12px] text-muted">{p.category ?? "No category"}{!p.isVisible ? " · hidden" : ""}</span>
                    </span>
                  </label>
                </li>
              );
            })}
            {!loading && rows.length === 0 && <li className="px-1 py-2 text-[13px] text-muted">No product matches that.</li>}
            {page < lastPage && (
              <li>
                <button type="button" disabled={loading} onClick={() => setPage(page + 1)} className="w-full cursor-pointer rounded-[10px] border border-line-strong bg-card py-2 text-[13px] font-semibold hover:border-ink/40">Show more</button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
