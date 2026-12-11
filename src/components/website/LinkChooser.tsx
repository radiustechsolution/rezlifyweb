"use client";

import { useEffect, useState } from "react";
import { fetchProducts, type SiteProduct } from "@/lib/site-products";
import { categorySlug } from "../site-templates/anchor/helpers";
import { cn } from "@/lib/utils";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";

type Kind = "default" | "shop" | "chat" | "whatsapp" | "call" | "email" | "category" | "product" | "page" | "web";
/** The ready-made places, stored as one word. */
const TOKENS: Partial<Record<Kind, string>> = { shop: "rezlify:shop", chat: "rezlify:chat", whatsapp: "rezlify:whatsapp", call: "rezlify:call", email: "rezlify:email" };
export type PageChoice = { slug: string; title: string };

const KINDS: { key: Kind; label: string }[] = [
  { key: "shop", label: "My shop" },
  { key: "chat", label: "Chat on Rezlify" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "call", label: "Phone call" },
  { key: "email", label: "Email" },
  { key: "category", label: "A category" },
  { key: "product", label: "A product" },
  { key: "page", label: "A page of my site" },
  { key: "web", label: "Another web address" },
];

/** What kind of place an address points to. An empty one means the shop. */
function kindOf(value: string, pages: PageChoice[], hasDefault = false): Kind {
  const v = value.trim();
  if (!v) return hasDefault ? "default" : "shop";
  const token = (Object.keys(TOKENS) as Kind[]).find((k) => TOKENS[k] === v);
  if (token) return token;
  if (/^\/category\/[a-z0-9-]+$/.test(v)) return "category";
  if (/^\/shop\/[a-z0-9-]+$/.test(v) && v !== "/shop/order") return "product";
  if (v === "/" || pages.some((p) => `/${p.slug}` === v || (p.slug === "" && v === "/"))) return "page";
  return "web";
}

/** Where a button goes, chosen from the owner's own shop and pages instead of typed. Saves the same address text as before. */
export function LinkChooser({ label, value, busy, pages, usual, onPick }: { label: string; value: string; busy: boolean; pages: PageChoice[]; /** What the button does when nothing is chosen, e.g. "Chat on Rezlify". */ usual?: string; onPick: (value: string) => void }) {
  const [kind, setKind] = useState<Kind>(() => kindOf(value, pages, !!usual));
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
  const slug = kindOf(value, pages, !!usual) === "product" ? value.replace("/shop/", "") : "";
  useEffect(() => {
    if (!slug) { setChosen(""); return; }
    let live = true;
    fetchProducts({ q: slug.replace(/-/g, " "), perPage: 20 }).then((r) => live && setChosen(r.data.find((p) => p.slug === slug)?.name ?? slug)).catch(() => undefined);
    return () => { live = false; };
  }, [slug]);

  // The owner's products, a page at a time. Typing narrows the list.
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => { setSearch(typed.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(t);
  }, [typed]);
  useEffect(() => {
    if (kind !== "product") return;
    let live = true;
    setLoading(true);
    fetchProducts({ page, perPage: 20, q: search, sort: "name", status: "visible" })
      .then((r) => { if (!live) return; setRows((cur) => (page === 1 ? r.data : [...cur, ...r.data])); setLastPage(r.meta.lastPage); })
      .catch(() => undefined)
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [kind, page, search]);

  const pick = (next: Kind) => {
    setKind(next);
    if (next === "default") onPick("");
    else if (TOKENS[next]) onPick(TOKENS[next] as string);
  };
  const current = kindOf(value, pages, !!usual) === kind ? value : "";

  return (
    <div className="space-y-1.5">
      <span className="block text-[12px] text-muted">{label}</span>
      <select className={field} value={kind} disabled={busy} onChange={(e) => pick(e.target.value as Kind)} aria-label={label}>
        {usual && <option value="default">Usual: {usual}</option>}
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
          {current && <p className="m-0 rounded-[10px] border border-brand-500 bg-brand-500/10 px-2.5 py-1.5 text-[13px] font-semibold text-ink">{chosen || "…"}</p>}
          <input type="search" className={field} value={typed} placeholder="Search your products" aria-label="Search your products" onChange={(e) => setTyped(e.target.value)} />
          <ul className={cn("m-0 max-h-56 list-none space-y-1 overflow-y-auto p-0", loading && "opacity-60")}>
            {rows.map((p) => {
              const on = `/shop/${p.slug}` === current;
              return (
                <li key={p.id}>
                  <button type="button" disabled={busy} onClick={() => onPick(`/shop/${p.slug}`)} className={cn("flex w-full cursor-pointer items-center gap-2 rounded-[10px] border px-2 py-1.5 text-left text-[13px] font-semibold text-ink", on ? "border-brand-500 bg-brand-500/10" : "border-line bg-card hover:border-ink/40")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.photos[0] ? <img src={p.photos[0].url} alt="" loading="lazy" className="size-8 shrink-0 rounded-[6px] object-cover" /> : <span className="size-8 shrink-0 rounded-[6px] bg-sand" />}
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  </button>
                </li>
              );
            })}
            {!loading && rows.length === 0 && <li className="px-1 py-2 text-[13px] text-muted">{search ? "No product matches that." : "You have not added any products yet."}</li>}
            {page < lastPage && (
              <li><button type="button" disabled={loading} onClick={() => setPage(page + 1)} className="w-full cursor-pointer rounded-[10px] border border-line-strong bg-card py-2 text-[13px] font-semibold text-ink hover:border-ink/40">Show more</button></li>
            )}
          </ul>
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
