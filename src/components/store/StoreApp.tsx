"use client";

import { useCallback, useMemo, useState } from "react";
import { useCart } from "@/lib/cart";
import type { ShopPage } from "@/lib/server/shops";
import type { PolicyKey, ProductQuery, SiteContent, SitePublic, StoreFeed, StoreProductPage, StoreProducts as Result } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist";
import { Store, lookTokens, tokenStyle, type StoreCtx, type StoreLinks } from "./kit";
import { Announcement, Bag, Footer, Header, QuickAdd, Wishlist } from "./StoreFrame";
import { StoreHome } from "./StoreHome";
import { PolicyView, TrackView } from "./StorePages";
import { StoreProduct } from "./StoreProduct";
import { StoreProducts } from "./StoreProducts";

/**
 * A store webpage (type "store"): a real online shop in one of three looks (Boutique, Mega store,
 * Modern minimal). Bag and wishlist live on the visitor's device; checkout happens on Rezlify,
 * where one payment is held safely until the order arrives.
 *
 * Layout follows the page's own width (container queries), so the builder's preview box shows
 * exactly what a phone or computer would.
 */

type Props = {
  content: SiteContent;
  site: Pick<SitePublic, "shop"> & { name?: string | null };
  page: ShopPage | null;
  rezlify: string;
  store: StoreFeed | null;
  /** The store's products page (with ?preview= on a shared preview). */
  productsHref: string | null;
  homeHref?: string;
  /** Show all products instead of the home page. */
  products?: { result: Result | null; query: ProductQuery } | null;
  /** A product's page on the store, with {slug} in place of "slug-id" (e.g. /p/{slug}). */
  productHref?: string | null;
  /** Show one product instead of the home page. */
  product?: StoreProductPage | null;
  /** The store's simple pages, with {page} in place of e.g. "track" (e.g. /{page}?preview=…). */
  pageHref?: string | null;
  /** Show a policy or Track order instead of the home page. */
  view?: { kind: "policy"; policy: PolicyKey } | { kind: "track" } | null;
  compact?: boolean;
  framed?: boolean;
};

const KEYFRAMES = `
@keyframes st-in { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
@keyframes st-fade { from { opacity: .35 } to { opacity: 1 } }
.sp-in { animation: st-in .7s cubic-bezier(.2,.7,.2,1) both }
.sp-fade { animation: st-fade .8s ease both }
@media (prefers-reduced-motion: reduce) { .sp-in, .sp-fade { animation: none !important } }
`;

/** Adds query values to a link that may already have some (e.g. ?preview=). */
function withQuery(href: string, values: Record<string, string | null | undefined>): string {
  const [path, query = ""] = href.split("?");
  const params = new URLSearchParams(query);
  for (const [k, v] of Object.entries(values)) {
    if (v) params.set(k, v);
    else params.delete(k);
  }
  const q = params.toString();
  return q ? `${path}?${q}` : path;
}

export function StoreApp({ content, site, page, rezlify, store, productsHref, homeHref = "/", products = null, productHref = null, product = null, pageHref = null, view = null, compact = false, framed = false }: Props) {
  const look = content.store?.look ?? "minimal";
  const accent = content.theme.accent ?? "#0B6B45";
  const tokens = lookTokens(look, accent);
  const shopOn = !framed && Boolean(site.name);
  const cartState = useCart(shopOn ? (site.name ?? null) : null);
  const wishState = useWishlist(shopOn ? (site.name ?? null) : null);
  const [bag, setBag] = useState(false);
  const [wishOpen, setWishOpen] = useState(false);
  const [quick, setQuick] = useState<ListingSummary | null>(null);
  const openBag = useCallback(() => setBag(true), []);
  const openWish = useCallback(() => setWishOpen(true), []);

  const links = useMemo<StoreLinks>(() => {
    const productsBase = productsHref ?? `${rezlify}/shops/${site.shop.slug}`;
    const productsLink = (q?: Record<string, string | null | undefined>) => (q ? withQuery(productsBase, q) : productsBase);
    return {
      home: homeHref,
      products: productsLink,
      product: (l) => (productHref ? productHref.replace("{slug}", `${l.slug}-${l.id}`) : `${rezlify}/item/${l.slug}-${l.id}`),
      productOnStore: Boolean(productHref),
      target: (link) => {
        if (!link) return null;
        if (link === "products") return productsLink();
        if (link === "buynow") return productsLink({ buy_now: "1" });
        if (link === "deals") return productsLink({ sort: "price_asc" });
        if (link.startsWith("category:")) return productsLink({ category: link.slice(9) });
        if (link.startsWith("product:")) return productHref ? productHref.replace("{slug}", `item-${link.slice(8)}`) : `${rezlify}/item/item-${link.slice(8)}`;
        return null;
      },
      page: (path) => (pageHref ? pageHref.replace("{page}", path) : `${homeHref.replace(/\/$/, "")}/${path}`),
    };
  }, [productsHref, productHref, pageHref, homeHref, rezlify, site.shop.slug]);

  const ctx: StoreCtx = {
    look,
    content,
    site,
    page,
    store,
    rezlify,
    links,
    framed,
    compact,
    home: !view && !product && !products,
    cart: shopOn ? cartState : null,
    wish: shopOn ? wishState : null,
    openBag,
    openWish,
    quickAdd: (l) => setQuick(l),
  };

  return (
    <Store.Provider value={ctx}>
      <div style={tokenStyle(tokens, accent)} className={cn("@container relative min-h-full overflow-x-clip bg-[var(--st-bg)] font-sans text-[var(--st-ink)] antialiased")}>
        <style>{KEYFRAMES}</style>
        <Announcement />
        <Header />
        {view?.kind === "policy" ? (
          <PolicyView policy={view.policy} />
        ) : view?.kind === "track" ? (
          <TrackView />
        ) : product ? (
          <StoreProduct product={product} />
        ) : products ? (
          <StoreProducts result={products.result} query={products.query} />
        ) : (
          <StoreHome />
        )}
        <Footer />
        <Bag open={bag} onClose={() => setBag(false)} />
        <Wishlist open={wishOpen} onClose={() => setWishOpen(false)} />
        <QuickAdd item={quick} onClose={() => setQuick(null)} />
      </div>
    </Store.Provider>
  );
}
