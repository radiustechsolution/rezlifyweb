"use client";

import { useEffect, useMemo, useState } from "react";
import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { useBasket } from "../anchor/Basket";
import { categoriesOf, money, perUnit, safeUrl } from "../anchor/helpers";
import { fetchSlice, type Slice } from "@/lib/store-slice";
import { priceOf } from "../anchor/Product";
import { CartButton } from "./cart-button";
import { CategoryBar } from "./category";

/**
 * The shop window every Store design shares: a grid of products with, on the shop page, a search box,
 * category buttons and a sort. Colours come from the --an-* variables, and each design's own stylesheet
 * decides how round or square things are.
 */

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

type Sort = "arranged" | "low" | "high";

type Tab = "all" | "new" | "sale" | "featured";
const NEW_DAYS = 30;
const isNew = (p: PublishedProduct) => !!p.createdAt && Date.now() - new Date(p.createdAt).getTime() < NEW_DAYS * 86400000;
const isOnSale = (p: PublishedProduct) => !!p.compareAtPrice && p.compareAtPrice > p.price;

/**
 * `tabs` adds All / New / On sale / Featured above the grid (a tab with nothing in it is left out),
 * `prices` adds a from–to price range (in naira) to the filter bar.
 */
export function ShopGrid({ total, urlFilters = true, site, products, limit, filters, tabs, prices, cols = "md:grid-cols-4", ratio }: { total?: number; urlFilters?: boolean; site: PublishedSite; products: PublishedProduct[]; limit?: number; ratio?: string; filters?: boolean; tabs?: boolean; prices?: boolean; cols?: string }) {
  const [tab, setTab] = useState<Tab>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("arranged");
  const [fromUrl, setFromUrl] = useState(false);

  // A shop with more products than are loaded asks the server to search, filter, sort and show more.
  const initial = useMemo(() => (limit ? products.slice(0, limit) : products), [products, limit]);
  const server = total !== undefined && total > initial.length;
  const [remote, setRemote] = useState<{ items: PublishedProduct[]; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const asked = useMemo(
    () => ({ q: query.trim() || undefined, category: category ?? undefined, tab: tab === "all" ? undefined : tab, sort: sort === "low" ? "price_low" : sort === "high" ? "price_high" : undefined, min: from.trim() ? Number(from) : undefined, max: to.trim() ? Number(to) : undefined }),
    [query, category, tab, sort, from, to],
  );
  const filtering = Object.values(asked).some((v) => v !== undefined);

  // A search or an aisle chosen elsewhere on the site arrives in the address: ?q=… or ?cat=…
  useEffect(() => {
    if (!urlFilters) return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const cat = params.get("cat");
    if (q) setQuery(q.slice(0, 80));
    if (cat) {
      setCategory(cat.slice(0, 40));
      setFromUrl(true);
    }
  }, [urlFilters]);

  // Search and filters are asked of the server a moment after the visitor stops typing.
  useEffect(() => {
    if (!server) return;
    if (!filtering) {
      setRemote(null);
      setFailed(false);
      return;
    }
    let live = true;
    setLoading(true);
    const t = window.setTimeout(async () => {
      const got = await fetchSlice(site, { ...asked, limit: 24 });
      if (!live) return;
      setLoading(false);
      if (!got) return setFailed(true);
      setFailed(false);
      setRemote({ items: got.data, total: got.total });
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [server, filtering, asked, site]);

  const categories = useMemo(() => {
    if (server) return categoriesOf(site).map((c) => [c.name, c.count] as [string, number]);
    const counts = new Map<string, number>();
    for (const p of products) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [products, server, site]);

  const localShown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = from.trim() ? Number(from) * 100 : null;
    const max = to.trim() ? Number(to) * 100 : null;
    let list = products.filter((p) => {
      if (category && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !(p.category ?? "").toLowerCase().includes(q)) return false;
      if (tab === "new" && !isNew(p)) return false;
      if (tab === "sale" && !isOnSale(p)) return false;
      if (tab === "featured" && !p.featured) return false;
      const kobo = priceOf(p).kobo;
      if (min !== null && Number.isFinite(min) && kobo < min) return false;
      if (max !== null && Number.isFinite(max) && kobo > max) return false;
      return true;
    });
    if (sort !== "arranged") list = [...list].sort((a, b) => (sort === "low" ? priceOf(a).kobo - priceOf(b).kobo : priceOf(b).kobo - priceOf(a).kobo));
    return limit ? list.slice(0, limit) : list;
  }, [products, query, category, sort, limit, tab, from, to]);

  const list = server ? (remote?.items ?? initial) : localShown;
  const listTotal = server ? (remote ? remote.total : total ?? 0) : localShown.length;

  async function more() {
    setLoading(true);
    setFailed(false);
    const got = await fetchSlice(site, { ...asked, offset: list.length, limit: 24 });
    setLoading(false);
    if (!got || got.data.length === 0) return setFailed(true);
    setRemote({ items: [...list, ...got.data.filter((p) => !list.some((c) => c.id === p.id))], total: got.total });
  }

  const tabList = useMemo(() => {
    if (server && tabs) return (["all", "new", "sale", "featured"] as Tab[]).map((key) => ({ key, label: key === "all" ? "All" : key === "new" ? "New" : key === "sale" ? "On sale" : "Featured", n: 1 }));
    if (!tabs) return [] as { key: Tab; label: string; n: number }[];
    const all = [
      { key: "all" as Tab, label: "All", n: products.length },
      { key: "new" as Tab, label: "New", n: products.filter(isNew).length },
      { key: "sale" as Tab, label: "On sale", n: products.filter(isOnSale).length },
      { key: "featured" as Tab, label: "Featured", n: products.filter((p) => p.featured).length },
    ];
    return all.filter((t) => t.key === "all" || t.n > 0);
  }, [tabs, products, server]);

  const showBar = Boolean(filters) && (server || categories.length > 0 || products.length > 8);
  const chip = (on: boolean) => cn("sg-pill flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] px-4 text-sm font-semibold", on && "border-transparent");

  return (
    <div>
      {tabList.length > 1 && (
        <div role="tablist" aria-label="Show" className="mb-4 flex gap-1.5 overflow-x-auto border-b pb-0 md:mb-6" style={{ ...lineBorder, scrollbarWidth: "none" }}>
          {tabList.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className="-mb-px min-h-11 shrink-0 cursor-pointer border-b-2 bg-transparent px-4 text-[15px] font-bold" style={{ borderColor: tab === t.key ? "var(--an-act)" : "transparent", color: tab === t.key ? "var(--an-tx)" : "var(--an-mu)" }}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {showBar && (
        <div className="mb-5 flex flex-col gap-3 md:mb-8">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products"
              aria-label="Search products"
              className="sg-pill min-h-11 w-full rounded-full border-[1.5px] bg-transparent px-5 text-[15px] focus:outline-none md:max-w-[340px]"
              style={lineBorder}
            />
            {prices && (
              <div className="flex items-center gap-2 text-sm" style={muted}>
                <span>Price ₦</span>
                <input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value.replace(/\D/g, "").slice(0, 9))} placeholder="From" aria-label="Lowest price in naira" className="sg-pill min-h-11 w-[96px] rounded-full border-[1.5px] bg-transparent px-4 text-[15px] focus:outline-none" style={{ ...lineBorder, color: "var(--an-tx)" }} />
                <span>–</span>
                <input inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value.replace(/\D/g, "").slice(0, 9))} placeholder="To" aria-label="Highest price in naira" className="sg-pill min-h-11 w-[96px] rounded-full border-[1.5px] bg-transparent px-4 text-[15px] focus:outline-none" style={{ ...lineBorder, color: "var(--an-tx)" }} />
              </div>
            )}
            <label className="flex items-center gap-2 text-sm" style={muted}>
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="sg-pill min-h-11 rounded-full border-[1.5px] bg-transparent px-3 text-[15px] font-semibold focus:outline-none" style={{ ...lineBorder, color: "var(--an-tx)" }}>
                <option value="arranged">Our order</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>
          {categories.length > 0 && (
            <div role="group" aria-label="Categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" style={{ scrollbarWidth: "none" }}>
              <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)} className={chip(category === null)} style={category === null ? accentBg : lineBorder}>
                All <span className="text-xs opacity-70">{(server ? total ?? products.length : products.length).toLocaleString("en-NG")}</span>
              </button>
              {categories.map(([name, n]) => (
                <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(category === name ? null : name)} className={chip(category === name)} style={category === name ? accentBg : lineBorder}>
                  {name} <span className="text-xs opacity-70">{n}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {category && fromUrl && (
        <CategoryBar name={category} count={listTotal} onBack={() => { setCategory(null); setFromUrl(false); const u = new URL(window.location.href); u.searchParams.delete("cat"); window.history.replaceState(null, "", u.pathname + u.search + "#shop"); }} />
      )}

      {list.length === 0 && !loading ? (
        <div className="rounded-[20px] border px-6 py-12 text-center" style={lineBorder}>
          <p className="m-0 text-base" style={muted}>{products.length === 0 && !filtering ? "Products will show here." : "Nothing matches that."}</p>
          {(products.length > 0 || filtering) && (
            <button type="button" onClick={() => { setQuery(""); setCategory(null); setTab("all"); setFrom(""); setTo(""); }} className="sg-pill mt-4 min-h-11 cursor-pointer rounded-full px-6 text-sm font-bold" style={accentBg}>Show everything</button>
          )}
        </div>
      ) : (
        <div className={cn("grid grid-cols-2 items-stretch gap-x-3 gap-y-6 transition-opacity md:gap-x-5 md:gap-y-9", cols, loading && "opacity-60")} aria-busy={loading}>
          {list.map((p) => <ShopCard key={p.id} site={site} product={p} ratio={ratio} />)}
        </div>
      )}
      {server && list.length < listTotal && (
        <div className="mt-10 text-center">
          <button type="button" onClick={more} disabled={loading} className="sg-pill min-h-12 cursor-pointer rounded-full border-[1.5px] bg-transparent px-8 text-[15px] font-bold disabled:opacity-60" style={{ ...lineBorder, color: "var(--an-tx)" }}>
            {loading ? "Loading…" : `Show more (${(listTotal - list.length).toLocaleString("en-NG")} left)`}
          </button>
        </div>
      )}
      {server && failed && <p role="alert" className="mt-3 text-center text-sm" style={muted}>Could not load products. Please try again.</p>}
    </div>
  );
}

/** One product: the picture (a second one shows on hover), a sale or sold-out tag, the price, and a way to buy right here. */
export function ShopCard({ site, product, ratio = "aspect-[4/5]" }: { site: PublishedSite; product: PublishedProduct; ratio?: string }) {
  const price = priceOf(product);
  const first = safeUrl(product.photos[0]?.url);
  const second = safeUrl(product.photos[1]?.url);
  const href = `${site.basePath ?? ""}/shop/${product.slug}`;
  const sale = product.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;

  return (
    <div className="an-rv group flex flex-col">
      <a href={href} className="relative block overflow-hidden rounded-[16px] no-underline md:rounded-[22px]" aria-label={product.name}>
        <div className={cn("an-ph w-full", ratio)} role={first ? undefined : "img"} aria-label={first ? undefined : `Photo placeholder: ${product.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {first ? <img src={first} alt={product.name} loading="lazy" className="transition-transform duration-700 group-hover:scale-[1.04]" /> : site.basePath ? <span>Photo</span> : <span aria-hidden="true" className="!text-4xl font-bold uppercase">{product.name.slice(0, 1)}</span>}
        </div>
        {second && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={second} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        )}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
          {!product.inStock && <span className="sg-pill rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: "var(--an-tx)", color: "var(--an-bg)" }}>Sold out</span>}
          {product.inStock && sale > 0 && <span className="sg-pill rounded-full px-2.5 py-1 text-[11px] font-bold" style={accentBg}>-{sale}%</span>}
        </div>
      </a>
      <div className="mt-3 flex flex-1 flex-col gap-1">
        <span className="block h-4 truncate text-[11px] font-semibold uppercase leading-4 tracking-[.14em]" style={muted}>{product.category ?? ""}</span>
        <a href={href} title={product.name} className="an-big line-clamp-2 min-h-[2.2em] text-[17px] leading-[1.1] no-underline md:text-[21px]">{product.name}</a>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <div className="flex min-w-0 flex-col text-[15px]">
            <strong className="truncate">{price.from ? "From " : ""}{price.text}{perUnit(product.unit)}</strong>
            <s className="block h-4 truncate text-[12px] leading-4" style={muted}>{product.compareAtPrice ? money(product.compareAtPrice) : ""}</s>
          </div>
          <CartButton site={site} product={product} href={href} />
        </div>
      </div>
    </div>
  );
}

/** Adds to the basket in one tap when there is nothing to choose; otherwise it goes to the product to choose a size or colour. */
export function QuickAdd({ site, product, href, addLabel = "Add to basket" }: { site: PublishedSite; product: PublishedProduct; href: string; addLabel?: string }) {
  const ctx = useBasket();
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const base = "sg-pill flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full border-[1.5px] px-4 text-sm font-bold no-underline transition-opacity disabled:opacity-60";

  if (!product.inStock) return <span className={cn(base, "cursor-default opacity-60")} style={lineBorder}>Sold out</span>;
  const asks = product.options.length > 0 || (product.choiceGroups?.length ?? 0) > 0;
  if (asks || !ctx?.enabled || site.basePath) {
    return <a href={href} className={base} style={lineBorder}>{asks ? "Choose options" : "View"}</a>;
  }

  async function add() {
    if (!ctx) return;
    setState("busy");
    try {
      await ctx.add(product.id, null, product.minQuantity);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 1800);
  }

  return (
    <button type="button" onClick={add} disabled={state === "busy"} className={base} style={state === "done" ? accentBg : lineBorder}>
      {state === "busy" ? "Adding…" : state === "done" ? "Added ✓" : state === "failed" ? "Try again" : addLabel}
    </button>
  );
}

/** A thin bar above the header that says how buying works. Only for shops that have products. */
export function StoreStrip({ site }: { site: PublishedSite }) {
  if ((site.products?.length ?? 0) === 0) return null;
  const whatsapp = Boolean(site.contact.whatsapp || site.contact.phone);
  const parts = ["Order online", "Delivery or pickup", whatsapp ? "Chat on Rezlify or WhatsApp" : "Chat with us on Rezlify"];
  return (
    <div className="px-3 py-2 text-center text-[12px] font-semibold tracking-[.04em]" style={accentBg}>
      {parts.map((part, i) => (
        <span key={part} className={i === 2 ? "hidden sm:inline" : undefined}>
          {i > 0 && <span aria-hidden="true" className="mx-2 opacity-50">·</span>}
          {part}
        </span>
      ))}
    </div>
  );
}
