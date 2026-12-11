"use client";

import { useState } from "react";
import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { fetchSlice, type SliceParams } from "@/lib/store-slice";
import { cn } from "@/lib/utils";
import { ProductCard } from "../anchor/ProductCard";

const lineBorder = { borderColor: "var(--an-line)" } as const;

/**
 * A grid that starts with the first products and, when the shop has more, loads the next ones when asked.
 * `params` says which products the grid is about (a category, say); `total` is how many there are in all.
 */
export function MoreProducts({ site, initial, total, params, step = 24, className }: { site: PublishedSite; initial: PublishedProduct[]; total: number; params: SliceParams; step?: number; className?: string }) {
  const [items, setItems] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const left = Math.max(0, total - items.length);

  async function more() {
    setLoading(true);
    setFailed(false);
    const got = await fetchSlice(site, { ...params, offset: items.length, limit: step });
    setLoading(false);
    if (!got || got.data.length === 0) return setFailed(true);
    setItems((cur) => [...cur, ...got.data.filter((p) => !cur.some((c) => c.id === p.id))]);
  }

  return (
    <>
      <div className={cn("grid grid-cols-2 items-stretch gap-3 md:grid-cols-4 md:gap-5", className)}>
        {items.map((p) => <ProductCard key={p.id} site={site} product={p} />)}
      </div>
      {left > 0 && (
        <div className="mt-8 text-center">
          <button type="button" onClick={more} disabled={loading} className="min-h-12 cursor-pointer rounded-full border-[1.5px] bg-transparent px-8 text-[15px] font-bold disabled:opacity-60" style={{ ...lineBorder, color: "var(--an-tx)" }}>
            {loading ? "Loading…" : `Show more (${left.toLocaleString("en-NG")} left)`}
          </button>
          {failed && <p role="alert" className="mt-2 text-sm" style={{ color: "var(--an-mu)" }}>Could not load more. Please try again.</p>}
        </div>
      )}
    </>
  );
}
