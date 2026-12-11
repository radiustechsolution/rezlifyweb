"use client";

import { useMemo } from "react";
import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { ProductCard } from "../anchor/Product";
import { MoreProducts } from "./MoreProducts";
import { CategoryBar, useCategory } from "./category";

/**
 * The plain product grid the simpler designs use: equal-height cards, four across on a computer and two on a phone.
 * A visitor who picked a category (?cat=…) gets that category's own page with every product in it.
 */
export function ProductGrid({ site, products, limit, total, urlFilters = true, cols = "md:grid-cols-4" }: { site: PublishedSite; products: PublishedProduct[]; limit?: number; total?: number; urlFilters?: boolean; cols?: string }) {
  const { category, set, fromUrl } = useCategory(urlFilters);
  const shown = useMemo(() => (category ? products.filter((p) => p.category === category) : limit ? products.slice(0, limit) : products), [products, category, limit]);

  // More products than are loaded: the first ones, then "Show more" from the server.
  const first = limit ? products.slice(0, limit) : products;
  if (total !== undefined && total > first.length) return <MoreProducts site={site} initial={first} total={total} params={{}} className={cols} />;

  return (
    <div>
      {category && fromUrl && <CategoryBar name={category} count={shown.length} onBack={() => set(null)} />}
      {shown.length === 0 ? (
        <p className="m-0 text-[15px]" style={{ color: "var(--an-mu)" }}>Nothing here yet.</p>
      ) : (
        <div className={cn("grid grid-cols-2 items-stretch gap-3 md:gap-5", cols)}>
          {shown.map((p) => <ProductCard key={p.id} site={site} product={p} />)}
        </div>
      )}
    </div>
  );
}
