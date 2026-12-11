"use client";

import { useEffect, useState } from "react";
import { fetchProducts, type SiteProduct } from "@/lib/site-products";
import { categorySlug } from "../site-templates/anchor/helpers";
import { cn } from "@/lib/utils";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";

type Kind = "shop" | "category" | "product" | "page" | "web";
export type PageChoice = { slug: string; title: string };

const KINDS: { key: Kind; label: string }[] = [
  { key: "shop", label: "My shop" },
  { key: "category", label: "A category" },
  { key: "product", label: "A product" },
  { key: "page", label: "A page of my site" },
  { key: "web", label: "Another web address" },
];

/** What kind of place an address points to. An empty one means the shop. */
function kindOf(value: string, pages: PageChoice[]): Kind {
  const v = value.trim();
  if (!v) return "shop";
  if (/^\/category\/[a-z0-9-]+$/.test(v)) return "category";
  if (/^\/shop\/[a-z0-9-]+$/.test(v) && v !== "/shop/order") return "product";
  if (v === "/" || pages.some((p) => `/${p.slug}` === v || (p.slug === "" && v === "/"))) return "page";
  return "web";
}

/** Where a button goes, chosen from the owner's own shop and pages instead of typed. Saves the same address text as before. */
export function LinkChooser({ label, value, busy, pages, onPick }: { label: string; value: string; busy: boolean; pages: PageChoice[]; onPick: (value: string) => void }) {
  const [kind, setKind] = useState<Kind>(() => kindOf(value, pages));
  const [categories, setCategories] = useState<{ name: string; count: number }[] | null>(null);
  const [typed, setTyped] = useState("");
  const [rows, setRows] = useState<SiteProduct[]>([]);
  const [chosen, setChosen] = useState("");
  const [web, setWeb] = useState(kindOf(value, pages) === "web" ? value : "");

  useEffect(() => {
    if (kind !== "category" || categories) return;
    let live = true;
    fetchProducts({ perPage: 1 }).then((r) => live && setCategories(r.categories)).catch(() => live && setCategories([]));
    return () => { live = false; };
  }, [kind, categories]);

  // The product already chosen, by name.
  const slug = kindOf(value, pages) === "product" ? value.replace("/shop/", "") : "";
  useEffect(() => {
    if (!slug) { setChosen(""); return; }
    let live = true;
    fetchProducts({ q: slug.replace(/-/g, " "), perPage: 20 }).then((r) => live && setChosen(r.data.find((p) => p.slug === slug)?.name ?? slug)).catch(() => undefined);
    return () => { live = false; };
  }, [slug]);

  // Products matching what is typed.
  useEffect(() => {
    if (kind !== "product" || !typed.trim()) { setRows([]); return; }
    let live = true;
    const t = window.setTimeout(() => fetchProducts({ q: typed.trim(), perPage: 8, sort: "name" }).then((r) => live && setRows(r.data)).catch(() => undefined), 300);
    return () => { live = false; window.clearTimeout(t); };
  }, [kind, typed]);

  const pick = (next: Kind) => {
    setKind(next);
    if (next === "shop") onPick("");
  };
  const current = kindOf(value, pages) === kind ? value : "";

  return (
    <div className="space-y-1.5">
      <span className="block text-[12px] text-muted">{label}</span>
      <select className={field} value={kind} disabled={busy} onChange={(e) => pick(e.target.value as Kind)} aria-label={label}>
        {KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
      </select>

      {kind === "category" && (
        categories && categories.length === 0 ? (
          <p className="m-0 text-[13px] text-muted">None of your products has a category yet.</p>
        ) : (
          <select className={field} disabled={busy || !categories} value={current} onChange={(e) => onPick(e.target.value)} aria-label="Category">
            <option value="">{categories ? "Choose a category" : "Loading…"}</option>
            {(categories ?? []).map((c) => <option key={c.name} value={`/category/${categorySlug(c.name)}`}>{c.name} ({c.count})</option>)}
          </select>
        )
      )}

      {kind === "product" && (
        <div className="space-y-1.5">
          {current && <p className="m-0 rounded-[10px] border border-brand-500 bg-brand-50 px-2.5 py-1.5 text-[13px] font-semibold">{chosen || "…"}</p>}
          <input type="search" className={field} value={typed} placeholder={current ? "Search to choose another" : "Search your products"} aria-label="Search your products" onChange={(e) => setTyped(e.target.value)} />
          {rows.length > 0 && (
            <ul className="m-0 max-h-44 list-none space-y-1 overflow-y-auto p-0">
              {rows.map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={busy} onClick={() => { onPick(`/shop/${p.slug}`); setTyped(""); setRows([]); }} className={cn("w-full cursor-pointer truncate rounded-[10px] border border-line bg-white px-2.5 py-1.5 text-left text-[13px] font-semibold hover:border-ink/40")}>{p.name}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {kind === "page" && (
        <select className={field} disabled={busy} value={current} onChange={(e) => onPick(e.target.value)} aria-label="Page">
          <option value="">Choose a page</option>
          {pages.map((p) => <option key={p.slug} value={p.slug === "" ? "/" : `/${p.slug}`}>{p.title}</option>)}
        </select>
      )}

      {kind === "web" && (
        <input className={field} value={web} disabled={busy} placeholder="https://" aria-label="Web address" onChange={(e) => setWeb(e.target.value)} onBlur={() => web !== value && onPick(web.trim())} />
      )}
    </div>
  );
}
