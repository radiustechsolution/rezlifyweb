"use client";

import { useRef } from "react";
import { PRODUCT_SORTS, type ProductQuery, type StoreProducts as Result } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { Icon, ProductGrid, serif, useStore } from "./kit";

/** All of a store's products: categories down the side, search, sort and pages of 24. */
export function StoreProducts({ result, query }: { result: Result | null; query: ProductQuery }) {
  const { look, links } = useStore();
  const formRef = useRef<HTMLFormElement>(null);
  const items = result?.data ?? [];
  const meta = result?.meta;
  const cats = result?.categories ?? [];
  const current = { q: query.q, category: query.category, sort: query.sort, buy_now: query.buy_now };
  const link = (values: Record<string, string | null | undefined>) => links.products({ ...current, page: null, ...values });
  const [action, existing = ""] = links.products().split("?");
  const preview = new URLSearchParams(existing).get("preview");
  const catName = cats.find((c) => c.slug === query.category)?.name;
  const title = catName ?? (query.buy_now ? "Ready to Ship" : query.q ? `“${query.q}”` : "All Products");
  const wrap = "mx-auto w-full max-w-[1400px] px-4 @3xl:px-10";

  const side = (
    <nav className="space-y-1">
      {[{ slug: "", name: "All products", count: null as number | null }, ...cats].map((c) => {
        const active = c.slug ? query.category === c.slug : !query.category && !query.buy_now;
        return (
          <a
            key={c.slug || "all"}
            href={link({ category: c.slug || null, buy_now: null })}
            className={cn(
              "flex items-center justify-between px-3 py-2 text-[14px] transition-colors",
              look === "mega" ? "rounded-lg" : "",
              active ? (look === "mega" ? "bg-[var(--st-accent)] font-semibold text-[var(--accent-ink)]" : "font-semibold text-[var(--st-ink)] underline underline-offset-4") : "text-[var(--st-muted)] hover:text-[var(--st-ink)]",
            )}
          >
            <span className="truncate">{c.name}</span>
            {c.count !== null ? <span className="text-[12px] opacity-70">{c.count}</span> : null}
          </a>
        );
      })}
      <a href={link({ buy_now: query.buy_now ? null : "1", category: null })} className={cn("mt-3 flex items-center gap-2 px-3 py-2 text-[14px]", query.buy_now ? "font-semibold text-[var(--st-ink)]" : "text-[var(--st-muted)] hover:text-[var(--st-ink)]")}>
        <Icon name="bolt" className="h-4 w-4" fill={Boolean(query.buy_now)} />
        Buy now only
      </a>
    </nav>
  );

  return (
    <main className={cn("pb-24", look === "mega" ? "pt-4" : "pt-10 @3xl:pt-14")}>
      <div className={wrap}>
        {/* Breadcrumb and title */}
        <p className="text-[12px] text-[var(--st-muted)]">
          <a href={links.home} className="hover:text-[var(--st-ink)]">
            Home
          </a>
          <span className="mx-2">/</span>
          {catName ?? "Shop"}
        </p>
        <div className={cn("mt-3 flex flex-wrap items-end justify-between gap-4", look === "mega" && "rounded-xl bg-[var(--st-surface)] p-4")}>
          <div>
            <h1 className={cn("text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-[40px] leading-none @3xl:text-6xl") : look === "mega" ? "text-xl font-bold" : "text-3xl font-semibold tracking-[-0.02em] @3xl:text-[40px]")}>{title}</h1>
            <p className="mt-2 text-[13px] text-[var(--st-muted)]">{meta ? `${meta.total.toLocaleString("en-NG")} product${meta.total === 1 ? "" : "s"}` : "We couldn't load the products. Please refresh."}</p>
          </div>
          <form ref={formRef} action={action} method="get" className="flex w-full flex-wrap items-center gap-2 @3xl:w-auto">
            {preview ? <input type="hidden" name="preview" value={preview} /> : null}
            {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
            {query.buy_now ? <input type="hidden" name="buy_now" value="1" /> : null}
            <label className={cn("flex h-11 min-w-0 flex-1 items-center gap-2 px-3 @3xl:w-64 @3xl:flex-none", look === "mega" ? "rounded-full bg-[var(--st-soft)] ring-1 ring-[var(--st-line)]" : "border border-[var(--st-line)]")}>
              <Icon name="search" className="h-4 w-4 shrink-0 text-[var(--st-muted)]" />
              <input name="q" defaultValue={query.q ?? ""} maxLength={80} placeholder="Search" aria-label="Search products" className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[var(--st-ink)] outline-none" />
            </label>
            <label className={cn("flex h-11 items-center gap-2 px-3 text-[13px] text-[var(--st-muted)]", look === "mega" ? "rounded-full bg-[var(--st-soft)] ring-1 ring-[var(--st-line)]" : "border border-[var(--st-line)]")}>
              Sort
              <select name="sort" defaultValue={query.sort ?? "newest"} onChange={() => formRef.current?.requestSubmit()} className="h-full bg-transparent text-[14px] font-medium text-[var(--st-ink)] outline-none">
                {PRODUCT_SORTS.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </form>
        </div>

        {/* Categories as chips on phones */}
        {cats.length > 1 ? (
          <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 @5xl:hidden">
            {[{ slug: "", name: "All" }, ...cats].map((c) => {
              const active = c.slug ? query.category === c.slug : !query.category;
              return (
                <a
                  key={c.slug || "all"}
                  href={link({ category: c.slug || null })}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center px-4 text-[13px]",
                    look === "minimal" || look === "boutique" ? "border" : "rounded-full",
                    active ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-bg)]" : "border-[var(--st-line)] bg-[var(--st-surface)] text-[var(--st-ink)]",
                  )}
                >
                  {c.name}
                </a>
              );
            })}
          </div>
        ) : null}

        <div className={cn("mt-8 grid gap-10", cats.length > 1 && "@5xl:grid-cols-[220px_minmax(0,1fr)]")}>
          {cats.length > 1 ? <aside className={cn("hidden self-start @5xl:block", look === "mega" && "rounded-xl bg-[var(--st-surface)] p-2")}>{side}</aside> : null}
          <div className="min-w-0">
            {items.length ? (
              <ProductGrid items={items} dense />
            ) : meta ? (
              <div className={cn("px-6 py-20 text-center", look === "mega" ? "rounded-xl bg-[var(--st-surface)]" : "border border-[var(--st-line)]")}>
                <p className="font-semibold text-[var(--st-ink)]">Nothing here yet</p>
                <p className="mt-1 text-sm text-[var(--st-muted)]">Try another word or category.</p>
                <a href={links.products()} className="mt-5 inline-flex h-11 items-center bg-[var(--st-button)] px-6 text-[13px] font-semibold text-[var(--st-button-ink)]">
                  See all products
                </a>
              </div>
            ) : null}

            {meta && meta.last_page > 1 ? (
              <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pages">
                <a
                  href={meta.current_page > 1 ? link({ page: meta.current_page - 1 > 1 ? String(meta.current_page - 1) : null }) : undefined}
                  aria-disabled={meta.current_page <= 1}
                  className={cn("flex h-11 w-11 items-center justify-center border border-[var(--st-line)] text-[var(--st-ink)]", meta.current_page <= 1 && "pointer-events-none opacity-30", look === "mega" && "rounded-full")}
                  aria-label="Previous page"
                >
                  <Icon name="left" className="h-4 w-4" />
                </a>
                {pages(meta.current_page, meta.last_page).map((p, i) =>
                  p === null ? (
                    <span key={`gap${i}`} className="px-1 text-[var(--st-muted)]">
                      …
                    </span>
                  ) : (
                    <a
                      key={p}
                      href={link({ page: p > 1 ? String(p) : null })}
                      aria-current={p === meta.current_page ? "page" : undefined}
                      className={cn(
                        "flex h-11 min-w-11 items-center justify-center px-2 text-[14px]",
                        look === "mega" && "rounded-full",
                        p === meta.current_page ? "bg-[var(--st-button)] font-semibold text-[var(--st-button-ink)]" : "text-[var(--st-ink)] hover:bg-[var(--st-soft)]",
                      )}
                    >
                      {p}
                    </a>
                  ),
                )}
                <a
                  href={meta.current_page < meta.last_page ? link({ page: String(meta.current_page + 1) }) : undefined}
                  aria-disabled={meta.current_page >= meta.last_page}
                  className={cn("flex h-11 w-11 items-center justify-center border border-[var(--st-line)] text-[var(--st-ink)]", meta.current_page >= meta.last_page && "pointer-events-none opacity-30", look === "mega" && "rounded-full")}
                  aria-label="Next page"
                >
                  <Icon name="right" className="h-4 w-4" />
                </a>
              </nav>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

/** 1 … 4 5 6 … 12 */
function pages(current: number, last: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let p = 1; p <= last; p++) {
    if (p === 1 || p === last || Math.abs(p - current) <= 1) out.push(p);
    else if (out[out.length - 1] !== null) out.push(null);
  }
  return out;
}
