"use client";

import { useEffect, useMemo, useState } from "react";
import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { useBasket } from "../anchor/Basket";
import { money, perUnit, safeUrl } from "../anchor/helpers";
import { priceOf } from "../anchor/Product";
import { QuickAdd } from "../shared/shop";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

/** On a phone, a bar at the bottom that shows what is in the basket and opens it. */
export function BasketBar() {
  const ctx = useBasket();
  if (!ctx?.enabled || ctx.basket.count === 0) return null;
  const n = ctx.basket.count;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 md:hidden" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
      <button type="button" onClick={ctx.open} className="sw-bar flex min-h-14 w-full cursor-pointer items-center justify-between rounded-full px-6 text-base font-bold" style={accentBg}>
        <span>View basket · {n} {n === 1 ? "item" : "items"}</span>
        <span>{money(ctx.basket.subtotal)}</span>
      </button>
    </div>
  );
}

/**
 * The menu: a search box, category chips that stay at the top while you scroll, and the dishes in rows grouped by
 * category, each with a small picture, what it is, the price, and a button to add it or to choose protein, size and extras.
 */
export function SwiftMenu({ urlFilters = true, site, products, limit, plain, find = "Search the menu" }: { urlFilters?: boolean; site: PublishedSite; products: PublishedProduct[]; limit?: number; plain?: boolean; find?: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  useEffect(() => {
    if (!urlFilters) return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const cat = params.get("cat");
    if (q) setQuery(q.slice(0, 80));
    if (cat) setCategory(cat.slice(0, 40));
  }, [urlFilters]);

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const p of products) if (p.category && !seen.includes(p.category)) seen.push(p.category);
    return seen;
  }, [products]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q) || (p.category ?? "").toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q)));
    const cut = limit ? list.slice(0, limit) : list;
    const map = new Map<string, PublishedProduct[]>();
    for (const p of cut) {
      const key = p.category || "";
      map.set(key, [...(map.get(key) ?? []), p]);
    }
    return [...map.entries()].sort((a, b) => (a[0] === "" ? 1 : b[0] === "" ? -1 : categories.indexOf(a[0]) - categories.indexOf(b[0])));
  }, [products, query, category, limit, categories]);

  const showBar = !plain && (categories.length > 0 || products.length > 8);
  const chip = (on: boolean) => cn("flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] px-4 text-sm font-semibold", on && "border-transparent");

  return (
    <div>
      {showBar && (
        <div className="sticky top-0 z-20 -mx-1 flex flex-col gap-2.5 px-1 pb-3 pt-2" style={{ background: "var(--an-bg)" }}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={find} aria-label={find} className="min-h-11 w-full rounded-full border-[1.5px] bg-transparent px-5 text-[15px] focus:outline-none md:max-w-[380px]" style={lineBorder} />
          {categories.length > 0 && (
            <div role="group" aria-label="Menu groups" className="flex gap-2 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
              <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)} className={chip(category === null)} style={category === null ? accentBg : lineBorder}>All</button>
              {categories.map((name) => (
                <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(category === name ? null : name)} className={chip(category === name)} style={category === name ? accentBg : lineBorder}>{name}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="rounded-[20px] border px-6 py-12 text-center" style={lineBorder}>
          <p className="m-0 text-base" style={muted}>{products.length === 0 ? "The menu will show here." : "Nothing matches that."}</p>
          {products.length > 0 && (
            <button type="button" onClick={() => { setQuery(""); setCategory(null); }} className="mt-4 min-h-11 cursor-pointer rounded-full px-6 text-sm font-bold" style={accentBg}>Show everything</button>
          )}
        </div>
      ) : (
        groups.map(([name, list]) => (
          <section key={name || "more"} aria-label={name || "More"} className="mt-2 first:mt-0">
            {(groups.length > 1 || name) && <h3 className="an-big m-0 pb-1 pt-4 text-[22px] leading-none md:text-[26px]">{name || "More"}</h3>}
            <ul className="m-0 grid list-none gap-x-12 p-0 md:grid-cols-2">
              {list.map((p) => <Row key={p.id} site={site} product={p} />)}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function Row({ site, product }: { site: PublishedSite; product: PublishedProduct }) {
  const price = priceOf(product);
  const photo = safeUrl(product.photos[0]?.url);
  const href = `${site.basePath ?? ""}/shop/${product.slug}`;
  const asks = (product.choiceGroups?.length ?? 0) > 0 || product.options.length > 0;

  return (
    <li className={cn("an-rv flex items-center gap-3 border-t py-4 md:gap-4", !product.inStock && "opacity-70")} style={lineBorder}>
      <a href={href} aria-label={product.name} className="block shrink-0 overflow-hidden rounded-[14px] no-underline">
        <div className="an-ph size-[80px] md:size-[104px]" role={photo ? undefined : "img"} aria-label={photo ? undefined : `Photo placeholder: ${product.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt={product.name} loading="lazy" /> : <span>Photo</span>}
        </div>
      </a>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <a href={href} className="text-[16px] font-bold leading-tight no-underline md:text-[17px]">{product.name}</a>
        {product.description && <p className="m-0 line-clamp-2 text-[13px] leading-snug" style={muted}>{product.description}</p>}
        {asks && product.inStock && <span className="text-[12px]" style={muted}>Pick your options</span>}
        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[15px]">
          <strong>{price.from ? "From " : ""}{price.text}{perUnit(product.unit)}</strong>
          {product.compareAtPrice ? <s style={muted}>{money(product.compareAtPrice)}</s> : null}
        </div>
      </div>
      <div className="w-[100px] shrink-0 md:w-[124px]">
        {asks && product.inStock ? (
          <a href={href} className="flex min-h-11 w-full items-center justify-center rounded-full border-[1.5px] px-3 text-sm font-bold no-underline" style={lineBorder}>Choose</a>
        ) : (
          <QuickAdd site={site} product={product} href={href} addLabel="Add" />
        )}
      </div>
    </li>
  );
}
