"use client";

import { useEffect, useRef, useState } from "react";
import { fetchProducts, type SiteProduct } from "@/lib/site-products";
import { cn } from "@/lib/utils";
import { fieldClass } from "./Group";

/** The one product a Flash sale is about. The sale shows its name, photo and prices, and its button opens it. */
export function pickedSaleId(content: Record<string, unknown>): number | null {
  const f = content.filter as { by?: unknown; picked?: unknown } | undefined;
  if (f?.by !== "picked") return null;
  const id = Array.isArray(f.picked) ? f.picked.find((n): n is number => typeof n === "number") : undefined;
  return id ?? null;
}

export function SaleProductPicker({ content, busy, onSave }: { content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const chosen = pickedSaleId(content);
  const [current, setCurrent] = useState<SiteProduct | null>(null);
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<SiteProduct[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const ticket = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => { setSearch(typed.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(t);
  }, [typed]);

  // The product already chosen, by name.
  useEffect(() => {
    if (!chosen) { setCurrent(null); return; }
    let live = true;
    fetchProducts({ ids: [chosen], perPage: 1 }).then((r) => live && setCurrent(r.data[0] ?? null)).catch(() => undefined);
    return () => { live = false; };
  }, [chosen]);

  // Products to choose from. Ones already on sale come first.
  useEffect(() => {
    const mine = ++ticket.current;
    setLoading(true);
    fetchProducts({ page, perPage: 30, q: search, sort: "name", status: "visible" })
      .then((r) => {
        if (mine !== ticket.current) return;
        setRows((cur) => (page === 1 ? r.data : [...cur, ...r.data]));
        setLastPage(r.meta.lastPage);
        if (!search) setTotal(r.meta.total);
      })
      .catch(() => mine === ticket.current && setFailed(true))
      .finally(() => mine === ticket.current && setLoading(false));
  }, [page, search]);

  const choose = (id: number | null) => {
    const rest = { ...content };
    rest.filter = { by: "picked", categories: [], picked: id ? [id] : [] };
    return onSave(rest);
  };

  const ordered = [...rows].sort((a, b) => Number(!!b.compareAtPrice && b.compareAtPrice > b.price) - Number(!!a.compareAtPrice && a.compareAtPrice > a.price));
  const noSalePrice = current && !(current.compareAtPrice && current.compareAtPrice > current.price);

  return (
    <div className="space-y-3">
      {chosen ? (
        <div className="flex items-center gap-2.5 rounded-[10px] border border-brand-500 bg-brand-500/10 px-2.5 py-2 text-[13px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {current?.photos[0] ? <img src={current.photos[0].url} alt="" className="size-10 shrink-0 rounded-[8px] object-cover" /> : <span className="size-10 shrink-0 rounded-[8px] bg-sand" />}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{current?.name ?? "…"}</span>
            <span className="block text-[12px] text-muted">The button opens this product.</span>
          </span>
          <button type="button" disabled={busy} onClick={() => void choose(null)} className="cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold underline">Change</button>
        </div>
      ) : (
        <p className="m-0 text-[13px] text-muted">Choose the product this sale is for. Its name, photo and prices are shown, and the button opens it.</p>
      )}
      {current && !current.isVisible && <p role="alert" className="m-0 text-[13px] text-red-600">This product is hidden, so visitors will not see the sale. Choose another, or show it again.</p>}
      {noSalePrice && <p className="m-0 text-[13px] text-muted">This product has no old price, so no crossed-out price will show. Add one on the product to show the saving.</p>}

      {failed && <p role="alert" className="m-0 text-[13px] text-red-600">Your products could not be loaded. Close this and open it again.</p>}
      {total === 0 && <p className="m-0 text-[13px] text-muted">You have not added any products yet. Add some under Products, then come back.</p>}
      {(!chosen || total !== 0) && total !== 0 && (
        <div className="space-y-2">
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search your products" aria-label="Search your products" className={cn(fieldClass, "w-full")} />
          <ul className={cn("m-0 max-h-64 list-none space-y-1 overflow-y-auto p-0", loading && "opacity-60")}>
            {ordered.map((p) => {
              const on = p.id === chosen;
              const sale = !!p.compareAtPrice && p.compareAtPrice > p.price;
              return (
                <li key={p.id}>
                  <label className={cn("flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px]", on ? "border-brand-500 bg-brand-500/10" : "border-line")}>
                    <input type="radio" name="sale-product" className="size-4" checked={on} disabled={busy} onChange={() => void choose(p.id)} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.photos[0] ? <img src={p.photos[0].url} alt="" loading="lazy" className="size-9 shrink-0 rounded-[8px] object-cover" /> : <span className="size-9 shrink-0 rounded-[8px] bg-sand" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-[12px] text-muted">{sale ? "On sale" : p.category ?? "No category"}</span>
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
