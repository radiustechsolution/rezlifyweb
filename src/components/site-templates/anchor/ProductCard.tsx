import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { CartButton } from "../shared/cart-button";
import { money, perUnit, safeUrl } from "./helpers";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** What a visitor sees for the starting price: "From ₦x" when choices cost different amounts. */
export function priceOf(product: PublishedProduct): { text: string; from: boolean; kobo: number } {
  const prices = product.variants.map((v) => v.price).filter((n) => Number.isFinite(n));
  let low = prices.length ? Math.min(...prices) : product.price;
  let from = prices.length > 0 && Math.max(...prices) !== low;

  // What must be picked decides the lowest price: the cheapest protein, the smallest size…
  for (const group of product.choiceGroups ?? []) {
    if (group.min < 1) continue;
    const deltas = group.choices.filter((c) => c.available).map((c) => c.priceDelta).sort((a, b) => a - b);
    if (deltas.length === 0) continue;
    low += deltas.slice(0, group.min).reduce((s, d) => s + d, 0);
    if (deltas[0] !== deltas[deltas.length - 1]) from = true;
  }
  low = Math.max(0, low);
  return { text: money(low), from, kobo: low };
}

export function ProductImage({ product, className }: { product: PublishedProduct; className?: string }) {
  const url = safeUrl(product.photos[0]?.url);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${product.name}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={product.name} loading="lazy" /> : <span>Photo</span>}
    </div>
  );
}

/**
 * One product in the grid on a page. Every card is the same height: the name takes at most two lines, and the
 * price and the cart button always sit in the same place at the bottom.
 */
export function ProductCard({ site, product }: { site: PublishedSite; product: PublishedProduct }) {
  const price = priceOf(product);
  const href = `${site.basePath ?? ""}/shop/${product.slug}`;
  const sale = product.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const tag = "absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-bold";

  return (
    <div className="an-rv an-lift flex h-full flex-col overflow-hidden rounded-[18px] border md:rounded-[24px]" style={{ background: "var(--an-card)", ...lineBorder }}>
      <a href={href} aria-label={product.name} className="relative block no-underline">
        <ProductImage product={product} className="aspect-square w-full" />
        {!product.inStock ? <span className={tag} style={{ background: "var(--an-tx)", color: "var(--an-bg)" }}>Sold out</span> : sale > 0 ? <span className={tag} style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>-{sale}%</span> : null}
      </a>
      <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
        <a href={href} title={product.name} className="an-big line-clamp-2 min-h-[2.3em] text-[17px] leading-[1.15] no-underline md:text-[20px]">{product.name}</a>
        <div className="mt-auto flex min-h-[44px] items-end justify-between gap-2 pt-1.5">
          <div className="flex min-w-0 flex-col text-[14px] md:text-[15px]">
            <strong className="truncate">{price.from ? "From " : ""}{price.text}{perUnit(product.unit)}</strong>
            <s className="block h-4 truncate text-[12px] leading-4" style={muted}>{product.compareAtPrice ? money(product.compareAtPrice) : ""}</s>
          </div>
          <CartButton site={site} product={product} href={href} />
        </div>
      </div>
    </div>
  );
}

