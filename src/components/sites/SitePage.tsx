"use client";

/* eslint-disable @next/next/no-img-element -- photos come from several hosts and must work on any domain */

import { useEffect, useRef, useState } from "react";
import type { SvcView } from "@/components/svc/pages";
import { ShopApp } from "@/components/shop/ShopApp";
import { isShopTemplate } from "@/components/shop/templates";
import { BizApp } from "@/components/biz/BizApp";
import { BrandLogo } from "@/components/sites/BrandLogo";
import { AddToCart, CartButton, CartDrawer } from "@/components/sites/SiteCart";
import { StoreApp } from "@/components/store/StoreApp";
import { brandOf } from "@/lib/brand-mark";
import { useCart } from "@/lib/cart";
import { accentVars } from "@/lib/color";
import { formatNaira } from "@/lib/format";
import type { ShopPage } from "@/lib/server/shops";
import { PRODUCT_SORTS, type PolicyKey, type ProductQuery, type StoreProductPage, type SiteContent, type SitePublic, type SiteSection, type SocialKey, type StoreFeed, type StoreProducts, type StoreShelf } from "@/lib/sites";
import type { PortfolioProject } from "@/lib/portfolio";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * A business webpage: the owner's settings (colours, layout, texts, sections, testimonials…) around
 * what the business already has on Rezlify. Buying, booking and chatting go back to Rezlify, so
 * payments stay protected. Used for the public page (name.rezlify.com) and the builder's live preview.
 *
 * Layout follows the page's own width (container queries: @2xl ≈ tablet, @3xl, @5xl ≈ desktop),
 * so the preview box shows exactly what a phone or computer would.
 * Motion: a glowing grid in the hero that follows the pointer, drifting colour, a moving strip,
 * sections that rise in, counting highlights. All of it stops for people who turn motion off.
 * The owner can switch the grid and the strip off.
 *
 * Three types, each with its own pattern: a store (shelves, categories, an all-products page),
 * a business (services, how booking works, quick facts) and a portfolio (work first, with a page
 * for each project: pass `work` to show one).
 *
 * Stores also get shelves (featured, new, hot, under ₦X, Buy now, most viewed, categories) and an
 * "all products" page with search, categories, sorting and pages (pass `products` to show it).
 */

type Props = {
  content: SiteContent;
  /** name: the webpage's address (stores keep a cart under it). */
  site: Pick<SitePublic, "shop"> & { name?: string | null };
  page: ShopPage | null;
  /** Where Rezlify links go: https://www.rezlify.com on the live site. */
  rezlify: string;
  /** The builder's phone preview: tighter spacing. */
  compact?: boolean;
  /** Inside the builder's preview box: nothing pinned to the browser window; page links open a new tab. */
  framed?: boolean;
  /** A store's shelves. */
  store?: StoreFeed | null;
  /** The products page of this webpage (with ?preview= when it's a shared preview). */
  productsHref?: string | null;
  /** Show the products page instead of the home page. */
  products?: { result: StoreProducts | null; query: ProductQuery; homeHref: string } | null;
  /** A project's page on this webpage, with {id} in place of the project (e.g. /work/{id}). */
  workHref?: string | null;
  /** Show one portfolio project instead of the home page. */
  work?: { project: PortfolioProject; homeHref: string } | null;
  /** The webpage's home (with ?preview= on a shared preview). */
  homeHref?: string;
  /** Stores: a product's page, with {slug} in place of "slug-id". */
  productHref?: string | null;
  /** Stores: show one product. */
  product?: StoreProductPage | null;
  /** Stores: their simple pages, with {page} in place of e.g. "track". */
  pageHref?: string | null;
  /** Business templates: show one of the website's own pages (services, a service, about, work, contact). */
  svcView?: SvcView | null;
  /** Stores: show a policy or Track order. */
  storeView?: { kind: "policy"; policy: PolicyKey } | { kind: "track" } | null;
};

type IconName = SocialKey | "whatsapp" | "phone" | "mail" | "pin" | "clock" | "shield" | "star" | "arrow" | "plus" | "bag" | "spark" | "search" | "back" | "bolt";

const icons: Record<IconName, string> = {
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01",
  tiktok: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.3 4.4 5 4.6",
  facebook: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z",
  x: "M4 4l16 16M20 4 4 20",
  youtube: "M3 8.5C3 6.6 4.6 5 6.5 5h11C19.4 5 21 6.6 21 8.5v7c0 1.9-1.6 3.5-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5v-7ZM10 9v6l5-3-5-3Z",
  linkedin: "M5 9v10M5 5v.01M10 19v-6a3 3 0 0 1 6 0v6M10 9v10",
  whatsapp: "M4 20l1.3-4A8 8 0 1 1 8 19L4 20Zm5-12c0 4 3 7 7 7l1-2-2.5-1-1 1c-1.2-.5-2-1.3-2.5-2.5l1-1L11 7 9 8Z",
  phone: "M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  pin: "M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2",
  shield: "M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Zm-3 9 2 2 4-4",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  bag: "M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4",
  back: "M19 12H5M11 18l-6-6 6-6",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6l1-7Z",
};

/** The page's own keyframes (kept here so every webpage works on its own). */
const KEYFRAMES = `
@keyframes sp-drift { 0%,100% { transform: translate3d(0,0,0) scale(1) } 50% { transform: translate3d(4%, -6%, 0) scale(1.08) } }
@keyframes sp-drift2 { 0%,100% { transform: translate3d(0,0,0) scale(1) } 50% { transform: translate3d(-6%, 4%, 0) scale(1.12) } }
@keyframes sp-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@keyframes sp-rise { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
@keyframes sp-pulse { 0%,100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--site-accent) 45%, transparent) } 50% { box-shadow: 0 0 0 10px transparent } }
.sp-rise { animation: sp-rise .8s cubic-bezier(.2,.7,.2,1) both }
.sp-reveal { opacity: 0; transform: translateY(26px); transition: opacity .8s cubic-bezier(.2,.7,.2,1), transform .8s cubic-bezier(.2,.7,.2,1) }
.sp-reveal[data-in="1"] { opacity: 1; transform: none }
@media (prefers-reduced-motion: reduce) {
  .sp-motion, .sp-rise { animation: none !important }
  .sp-reveal { opacity: 1 !important; transform: none !important; transition: none !important }
}
`;

function Icon({ name, className = "h-4 w-4", fill = false }: { name: IconName; className?: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={icons[name]} />
    </svg>
  );
}

function Img({ src, alt = "", className }: { src: string | null | undefined; alt?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // A photo that failed before the page became interactive never fires onError: check once on mount.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, [src]);
  if (!src || failed) return <span className={cn("block bg-[color-mix(in_srgb,var(--site-accent)_10%,#eef0ee)]", className)} aria-hidden />;
  return <img ref={ref} src={src} alt={alt} className={className} onError={() => setFailed(true)} referrerPolicy="no-referrer" loading="lazy" />;
}

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex text-[var(--accent-text)]" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" className={className} fill={i <= Math.round(value)} />
      ))}
    </span>
  );
}

/** Fades and rises in when scrolled into view (works inside the builder's preview box too). */
function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-in={inView ? "1" : "0"} className={cn("sp-reveal", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** "500+" counts up from 0 when it comes into view; words ("24/7") stay as they are. */
function CountUp({ value }: { value: string }) {
  const m = value.match(/^(\D*)(\d[\d,]*)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, "")) : NaN;
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(Number.isFinite(target) ? 0 : NaN);

  useEffect(() => {
    if (!Number.isFinite(target) || !ref.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") {
      setShown(target);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1400);
        setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target]);

  if (!m || !Number.isFinite(target)) return <span>{value}</span>;
  return (
    <span ref={ref}>
      {m[1]}
      {shown.toLocaleString("en-NG")}
      {m[3]}
    </span>
  );
}

const waLink = (n: string) => `https://wa.me/234${n.replace(/^0/, "")}`;
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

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

/** Cards lift and pick up an accent edge on hover. */
function cardClass(dark: boolean) {
  return cn(
    "min-w-0 rounded-3xl ring-1 transition-all duration-300 hover:-translate-y-1",
    dark
      ? "bg-white/[0.04] ring-white/10 hover:ring-[color-mix(in_srgb,var(--site-accent)_55%,transparent)]"
      : "bg-white ring-black/[0.07] shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:shadow-[0_24px_50px_-24px_rgb(0_0_0/0.25)] hover:ring-[color-mix(in_srgb,var(--site-accent)_40%,transparent)]",
  );
}

const SHELVES: Record<StoreShelf, { kicker: string; title: string; more?: Record<string, string> }> = {
  featured: { kicker: "Featured", title: "Picked for you" },
  new: { kicker: "New arrivals", title: "Just in", more: { sort: "newest" } },
  hot: { kicker: "Hot this week", title: "What people are asking about", more: { sort: "hot" } },
  deals: { kicker: "Deals", title: "Great buys", more: { sort: "price_asc" } },
  buynow: { kicker: "Buy now", title: "Pay safely, right here", more: { buy_now: "1" } },
  popular: { kicker: "Most viewed", title: "Customer favourites", more: { sort: "popular" } },
};
const isShelf = (k: SiteSection): k is StoreShelf => k in SHELVES;

type Ctx = {
  c: SiteContent;
  page: ShopPage | null;
  dark: boolean;
  compact: boolean;
  rezlify: string;
  shopUrl: string;
  address: string | null;
  place: string;
  primary: { href: string; label: string; icon: IconName };
  offersServices: boolean;
  store: StoreFeed | null;
  productsHref: string | null;
  /** Links to this webpage's own pages open in a new tab (the builder's preview). */
  framed: boolean;
  workHref: string | null;
  /** A store's cart (not in the builder's preview). */
  cart: ReturnType<typeof useCart> | null;
  openCart: () => void;
};

export function SitePage(props: Props) {
  // A store from one of the shop templates (built from scratch).
  if (props.content.type === "store" && isShopTemplate(props.content.template)) {
    return (
      <ShopApp
        content={props.content}
        template={props.content.template}
        site={props.site}
        page={props.page}
        rezlify={props.rezlify}
        store={props.store ?? null}
        productsHref={props.productsHref ?? null}
        productHref={props.productHref ?? null}
        pageHref={props.pageHref ?? null}
        homeHref={props.homeHref ?? props.products?.homeHref ?? undefined}
        framed={props.framed}
        view={
          props.storeView?.kind === "policy"
            ? { kind: "policy", policy: props.storeView.policy }
            : props.storeView?.kind === "track"
              ? { kind: "track" }
              : props.product
              ? { kind: "product", product: props.product }
              : props.products
                ? { kind: "products", result: props.products.result, query: props.products.query }
                : { kind: "home" }
        }
      />
    );
  }
  // Stores are a full online shop of their own.
  if (props.content.type === "store") {
    return (
      <StoreApp
        content={props.content}
        site={props.site}
        page={props.page}
        rezlify={props.rezlify}
        store={props.store ?? null}
        productsHref={props.productsHref ?? null}
        homeHref={props.homeHref ?? props.products?.homeHref ?? props.work?.homeHref ?? undefined}
        products={props.products ? { result: props.products.result, query: props.products.query } : null}
        productHref={props.productHref ?? null}
        product={props.product ?? null}
        pageHref={props.pageHref ?? null}
        view={props.storeView ?? null}
        compact={props.compact}
        framed={props.framed}
      />
    );
  }
  // Businesses (artisans and services) and portfolios: their own website in one of three looks each.
  if (props.content.type === "business" || props.content.type === "portfolio") {
    return (
      <BizApp
        content={props.content}
        site={props.site}
        page={props.page}
        rezlify={props.rezlify}
        homeHref={props.homeHref ?? props.work?.homeHref ?? undefined}
        workHref={props.workHref ?? null}
        work={props.work ?? null}
        pageHref={props.pageHref ?? null}
        svcView={props.svcView ?? null}
        compact={props.compact}
        framed={props.framed}
      />
    );
  }
  return <ServicePage {...props} />;
}

/** Business and portfolio webpages. */
function ServicePage({ content: c, site, page, rezlify, compact = false, framed = false, store = null, productsHref = null, products = null, workHref = null, work = null }: Props) {
  const shop = page?.shop ?? null;
  const dark = c.theme.mode === "dark";
  const accent = c.theme.accent ?? "#0B6B45";
  const name = shop?.name ?? site.shop.name;
  const headline = c.headline?.trim() || name;
  const trade = shop?.artisan?.trade?.name ?? null;
  const place = [shop?.city, shop?.state].filter(Boolean).join(", ") || site.shop.place;
  const shopUrl = `${rezlify}/shops/${site.shop.slug}`;
  const offersServices = Boolean(shop?.artisan);
  const logo = site.shop.logoUrl ?? shop?.profilePhotoUrl ?? null;

  const primary = c.contact.whatsapp
    ? { href: waLink(c.contact.whatsapp), label: "Chat on WhatsApp", icon: "whatsapp" as const }
    : offersServices
      ? { href: `${shopUrl}/book`, label: "Book on Rezlify", icon: "shield" as const }
      : { href: shopUrl, label: "Shop on Rezlify", icon: "bag" as const };
  const isStore = c.type === "store";
  const cartOn = isStore && !framed && Boolean(site.name);
  const cartState = useCart(cartOn ? (site.name ?? null) : null);
  const cart = cartOn ? cartState : null;
  const [cartOpen, setCartOpen] = useState(false);
  const allProducts = isStore && productsHref ? productsHref : null;
  const hasWork = (shop?.portfolio?.length ?? 0) > 0 && c.sections.some((x) => x.key === "portfolio" && x.on);
  const secondary = allProducts
    ? { href: allProducts, label: "See all products", newTab: framed }
    : c.type === "portfolio" && hasWork
      ? { href: "#portfolio", label: "See my work", newTab: false }
      : offersServices
      ? { href: `${shopUrl}/book`, label: "Book on Rezlify", newTab: true }
      : { href: shopUrl, label: "See all products", newTab: true };

  const ctx: Ctx = { c, page, dark, compact, rezlify, shopUrl, address: site.shop.address, place, primary, offersServices, store, productsHref: allProducts, framed, workHref, cart, openCart: () => setCartOpen(true) };
  const on = c.sections.filter((s) => s.on && hasContent(s.key, ctx)).map((s) => s.key);
  const wrap = compact ? "px-5" : "mx-auto w-full max-w-6xl px-5 @2xl:px-8";
  const navKeys = on.filter((k) => ["categories", "featured", "new", "services", "products", "offerings", "packages", "portfolio", "gallery", "testimonials", "faq", "contact"].includes(k)).slice(0, allProducts ? 4 : 6);

  // The moving strip: what they do or sell, where, and that Rezlify checked them.
  const strip = [
    ...[shop?.artisan?.trade?.name, ...(shop?.artisan?.extraTrades ?? []).map((t) => t?.name)].filter(Boolean),
    ...(isStore ? (store?.categories ?? []).map((x) => x.name) : []),
    ...c.offerings.map((o) => o.title),
    place,
    site.shop.isVerified ? "Verified on Rezlify" : null,
    "Payment protected",
  ].filter(Boolean) as string[];

  let shade = false;

  return (
    <div
      style={{ ["--site-accent" as string]: accent, ...accentVars(accent) }}
      className={cn("@container relative min-h-full overflow-x-clip font-sans antialiased", dark ? "bg-[#0B100F] text-white" : "bg-white text-[#141917]")}
    >
      <style>{KEYFRAMES}</style>

      {/* Top bar */}
      <header className={cn("sticky top-0 z-30 border-b backdrop-blur-xl", dark ? "border-white/10 bg-[#0B100F]/75" : "border-black/[0.06] bg-white/75")}>
        <div className={cn(wrap, "flex h-16 items-center gap-3")}>
          <BrandLogo brand={brandOf(c.brand, name)} shopName={name} shopPhoto={logo} accent={accent} size={36} nameClass="text-[15px] font-bold tracking-tight" photoRing="ring-1 ring-black/10" letterFallback />
          <nav className="ml-auto hidden items-center gap-6 text-sm font-medium @5xl:flex">
            {(products || work ? [] : navKeys).map((k) => (
              <a key={k} href={`#${k}`} className={cn("transition-colors", dark ? "text-white/60 hover:text-white" : "text-black/55 hover:text-black")}>
                {navLabel(k)}
              </a>
            ))}
            {products || work ? (
              <a href={(products ?? work)!.homeHref} className={cn("transition-colors", dark ? "text-white/60 hover:text-white" : "text-black/55 hover:text-black")}>
                Home
              </a>
            ) : null}
            {allProducts ? (
              <a href={allProducts} {...(framed ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={cn("font-semibold transition-colors", products ? "text-[var(--accent-text)]" : dark ? "text-white hover:text-white" : "text-black hover:text-black")}>
                All products
              </a>
            ) : null}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2 @5xl:ml-2">
            {cart ? <CartButton count={cart.count} onClick={() => setCartOpen(true)} dark={dark} /> : null}
            <a href={primary.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--site-accent)] px-4 text-[13px] font-semibold text-[var(--accent-ink)] shadow-sm">
              <Icon name={primary.icon} />
              {c.contact.whatsapp ? "WhatsApp" : offersServices ? "Book" : "Shop"}
            </a>
          </div>
        </div>
      </header>

      {work ? (
        <WorkView ctx={ctx} wrap={wrap} project={work.project} homeHref={work.homeHref} others={(shop?.portfolio ?? []).filter((p) => p.id !== work.project.id)} />
      ) : products ? (
        <ProductsView ctx={ctx} wrap={wrap} result={products.result} query={products.query} homeHref={products.homeHref} productsHref={allProducts ?? products.homeHref} />
      ) : (
        <>
          <Hero c={c} dark={dark} compact={compact} wrap={wrap} headline={headline} name={name} trade={trade} place={place} primary={primary} secondary={secondary} verified={site.shop.isVerified} facts={c.type === "business" ? businessFacts(shop) : []} rating={shop?.serviceReviews?.summary ?? (shop?.owner.ratingCount ? { average: shop.owner.ratingAvg, count: shop.owner.ratingCount } : null)} />

          {c.theme.strip !== false && strip.length >= 3 ? <Marquee items={strip} dark={dark} /> : null}
        </>
      )}

      {(products || work ? [] : on).map((key) => {
        const ownBg = key === "highlights" || key === "cta";
        if (!ownBg) shade = !shade;
        return (
          <section
            key={key}
            id={key}
            className={cn("relative scroll-mt-20", ownBg ? "" : compact ? "py-14" : "py-16 @2xl:py-24", !ownBg && !shade ? (dark ? "bg-white/[0.025]" : "bg-[#F6F7F5]") : "")}
          >
            <Reveal>
              <SectionBody k={key} ctx={ctx} wrap={wrap} />
            </Reveal>
          </section>
        );
      })}

      <footer className={cn("border-t py-10 text-sm", dark ? "border-white/10 text-white/55" : "border-black/[0.06] text-black/50")}>
        <div className={cn(wrap, "flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between")}>
          <div className="flex flex-wrap items-center gap-3">
            <span>
              © {new Date().getFullYear()} {name}
            </span>
            <Socials c={c} dark={dark} small />
          </div>
          <a href={shopUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
            <Icon name="shield" className="h-4 w-4 text-[var(--accent-text)]" />
            {site.shop.isVerified ? "Verified on Rezlify" : "On Rezlify"} · pay safely through Rezlify
          </a>
        </div>
      </footer>

      {cart && site.name ? <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} store={site.name} rezlify={rezlify} dark={dark} /> : null}

      {/* Phones: WhatsApp always one tap away (not in the builder's preview box). */}
      {!framed && c.contact.whatsapp ? (
        <a
          href={waLink(c.contact.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="sp-motion fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--site-accent)] text-[var(--accent-ink)] shadow-xl animate-[sp-pulse_2.6s_ease-in-out_infinite] @3xl:hidden"
        >
          <Icon name="whatsapp" className="h-6 w-6" />
        </a>
      ) : null}
    </div>
  );
}

/* ---------------------------------- hero ---------------------------------- */

/** A fine grid that glows where the pointer is, with soft colour drifting behind it. */
function Backdrop({ dark, onPhoto = false, grid = true }: { dark: boolean; onPhoto?: boolean; grid?: boolean }) {
  const line = onPhoto ? "rgb(255 255 255 / 0.10)" : dark ? "rgb(255 255 255 / 0.07)" : "rgb(15 25 20 / 0.07)";
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {!onPhoto ? (
        <>
          <span className="sp-motion absolute -left-24 -top-32 h-[420px] w-[420px] rounded-full bg-[color-mix(in_srgb,var(--site-accent)_32%,transparent)] opacity-60 blur-3xl animate-[sp-drift_16s_ease-in-out_infinite]" />
          <span className="sp-motion absolute -right-20 top-24 h-[360px] w-[360px] rounded-full bg-[color-mix(in_srgb,var(--site-accent)_22%,transparent)] opacity-60 blur-3xl animate-[sp-drift2_20s_ease-in-out_infinite]" />
        </>
      ) : null}
      {grid ? (
        <>
      {/* The grid, faded towards the edges */}
      <span
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, #000 30%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, #000 30%, transparent 80%)",
        }}
      />
      {/* The same grid in the accent colour, only around the pointer */}
      <span
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          backgroundImage: "linear-gradient(to right, var(--site-accent) 1px, transparent 1px), linear-gradient(to bottom, var(--site-accent) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          opacity: "var(--spot-on, 0)",
          maskImage: "radial-gradient(220px circle at var(--mx, 50%) var(--my, 40%), rgb(0 0 0 / 0.55), transparent 70%)",
          WebkitMaskImage: "radial-gradient(220px circle at var(--mx, 50%) var(--my, 40%), rgb(0 0 0 / 0.55), transparent 70%)",
        }}
      />
        </>
      ) : null}
    </div>
  );
}

function Hero({
  c,
  dark,
  compact,
  wrap,
  headline,
  name,
  trade,
  place,
  primary,
  secondary,
  verified,
  rating,
  facts,
}: {
  c: SiteContent;
  dark: boolean;
  compact: boolean;
  wrap: string;
  headline: string;
  name: string;
  trade: string | null;
  place: string;
  primary: { href: string; label: string; icon: IconName };
  secondary: { href: string; label: string; newTab: boolean };
  verified: boolean;
  rating: { average: number; count: number } | null;
  facts: string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const layout = c.theme.layout;
  const onPhoto = layout === "bold";
  const sub = [trade, place].filter(Boolean).join(" · ");

  // Moves the glowing part of the grid with the mouse or finger.
  function track(e: React.PointerEvent) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    el.style.setProperty("--spot-on", "1");
  }

  const buttons = (
    <div className={cn("sp-rise mt-8 flex flex-wrap gap-3", layout === "minimal" && "justify-center")} style={{ animationDelay: "240ms" }}>
      <a
        href={primary.href}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex h-12 items-center gap-2 rounded-full bg-[var(--site-accent)] px-6 text-[15px] font-semibold text-[var(--accent-ink)] shadow-[0_12px_30px_-10px_var(--site-accent)] transition-transform hover:-translate-y-0.5"
      >
        <Icon name={primary.icon} />
        {primary.label}
      </a>
      <a
        href={secondary.href}
        {...(secondary.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={cn("group inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold ring-1 backdrop-blur transition-colors", onPhoto ? "bg-white/5 text-white ring-white/40 hover:bg-white/15" : dark ? "ring-white/20 hover:bg-white/5" : "bg-white/60 ring-black/15 hover:bg-white")}
      >
        {secondary.label}
        <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </a>
    </div>
  );

  const proof = (
    <div className={cn("sp-rise flex flex-wrap items-center gap-x-4 gap-y-2 text-sm", layout === "minimal" && "justify-center", onPhoto ? "text-white/85" : dark ? "text-white/70" : "text-black/60")}>
      {verified ? (
        <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1", onPhoto || dark ? "bg-white/10 text-white ring-white/15" : "bg-white/70 text-[var(--accent-text)] ring-[color-mix(in_srgb,var(--site-accent)_25%,transparent)]")}>
          <Icon name="shield" className="h-3.5 w-3.5" />
          Verified on Rezlify
        </span>
      ) : null}
      {rating && rating.count > 0 ? (
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Stars value={rating.average} className="h-3.5 w-3.5" />
          {rating.average.toFixed(1)} · {rating.count} review{rating.count === 1 ? "" : "s"}
        </span>
      ) : null}
    </div>
  );

  const big = compact ? "text-[36px]" : "text-[40px] @2xl:text-6xl @5xl:text-7xl";
  const title = (
    <h1 className={cn("sp-rise mt-6 font-extrabold leading-[1.02] tracking-[-0.04em]", big, layout === "minimal" && "mx-auto max-w-4xl", layout === "bold" && "max-w-4xl")} style={{ animationDelay: "80ms" }}>
      {headline}
    </h1>
  );
  const subline = (
    <div className="sp-rise" style={{ animationDelay: "160ms" }}>
      {headline !== name ? <p className={cn("mt-5 text-lg font-semibold", onPhoto ? "text-white/90" : dark ? "text-white/80" : "text-black/75")}>{name}</p> : null}
      {sub ? <p className={cn(headline !== name ? "mt-1" : "mt-5", onPhoto ? "text-white/70" : dark ? "text-white/55" : "text-black/50")}>{sub}</p> : null}
      {facts.length ? (
        <div className={cn("mt-5 flex flex-wrap gap-2", layout === "minimal" && "justify-center")}>
          {facts.map((f) => (
            <span key={f} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1", onPhoto || dark ? "bg-white/10 text-white ring-white/15" : "bg-white/70 text-black/70 ring-black/10")}>
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--site-accent)]" aria-hidden />
              {f}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );

  if (layout === "bold") {
    return (
      <div ref={ref} onPointerMove={track} className={cn("relative isolate overflow-hidden", compact ? "min-h-[480px]" : "min-h-[640px]")}>
        {c.heroPhotoUrl ? <Img src={c.heroPhotoUrl} className="absolute inset-0 -z-20 h-full w-full scale-105 object-cover" /> : <span className="absolute inset-0 -z-20 bg-[var(--site-accent)]" />}
        <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />
        <Backdrop dark onPhoto grid={c.theme.grid !== false} />
        <div className={cn(wrap, "flex flex-col justify-end py-14 text-white", compact ? "min-h-[480px]" : "min-h-[640px] @2xl:py-20")}>
          {proof}
          {title}
          {subline}
          {buttons}
        </div>
      </div>
    );
  }

  if (layout === "minimal") {
    return (
      <div ref={ref} onPointerMove={track} className="relative isolate overflow-hidden">
        <Backdrop dark={dark} grid={c.theme.grid !== false} />
        <div className={cn(wrap, "py-20 text-center", !compact && "@2xl:py-32")}>
          {proof}
          {title}
          {subline}
          {buttons}
        </div>
      </div>
    );
  }

  // classic: words on one side, the photo on the other
  return (
    <div ref={ref} onPointerMove={track} className="relative isolate overflow-hidden">
      <Backdrop dark={dark} grid={c.theme.grid !== false} />
      <div className={cn(wrap, "grid items-center gap-12 py-14", !compact && "@2xl:py-24 @5xl:grid-cols-[1.1fr_1fr] @5xl:gap-16")}>
        <div className="min-w-0">
          {proof}
          {title}
          {subline}
          {buttons}
        </div>
        {c.heroPhotoUrl ? (
          <div className="sp-rise relative" style={{ animationDelay: "200ms" }}>
            <span className="absolute -inset-3 rounded-[38px] bg-gradient-to-br from-[color-mix(in_srgb,var(--site-accent)_35%,transparent)] to-transparent" aria-hidden />
            <Img src={c.heroPhotoUrl} className={cn("relative w-full rounded-[32px] object-cover shadow-2xl shadow-black/20", compact ? "aspect-[4/3]" : "aspect-[4/3] @5xl:aspect-[5/6]")} />
            {/* A small floating card on the photo */}
            <span className={cn("absolute -bottom-5 left-5 inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ring-1", dark ? "bg-[#141a19] ring-white/10" : "bg-white ring-black/5")}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--site-accent)_14%,transparent)] text-[var(--accent-text)]">
                <Icon name="shield" />
              </span>
              Pay safely through Rezlify
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Marquee({ items, dark }: { items: string[]; dark: boolean }) {
  const row = [...items, ...items];
  return (
    <div className={cn("relative overflow-hidden border-y py-4", dark ? "border-white/10 bg-white/[0.02]" : "border-black/[0.06] bg-[color-mix(in_srgb,var(--site-accent)_5%,white)]")} aria-hidden>
      <div className="sp-motion flex w-max animate-[sp-marquee_32s_linear_infinite] gap-10 whitespace-nowrap">
        {[0, 1].map((n) => (
          <div key={n} className="flex gap-10">
            {row.map((t, i) => (
              <span key={`${n}${i}`} className={cn("inline-flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.14em]", dark ? "text-white/60" : "text-black/55")}>
                <Icon name="spark" className="h-4 w-4 text-[var(--accent-text)]" />
                {t}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- sections -------------------------------- */

function Title({ kicker, children, dark, center = false, action }: { kicker: string; children: React.ReactNode; dark: boolean; center?: boolean; action?: React.ReactNode }) {
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-4", center && "justify-center text-center")}>
      <div className="min-w-0">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-text)]">
          <span className="h-px w-6 bg-[var(--site-accent)]" aria-hidden />
          {kicker}
        </p>
        <h2 className={cn("mt-3 max-w-2xl text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] @2xl:text-[44px]", dark ? "text-white" : "text-[#141917]")}>{children}</h2>
      </div>
      {action}
    </div>
  );
}

function SectionBody({ k, ctx, wrap }: { k: SiteSection; ctx: Ctx; wrap: string }) {
  const { c, page, dark, compact, rezlify, shopUrl, store, productsHref, framed } = ctx;
  const shop = page?.shop;
  const muted = dark ? "text-white/65" : "text-black/60";
  const card = cardClass(dark);
  const pageLink = framed ? { target: "_blank", rel: "noopener noreferrer" } : {};

  if (isShelf(k)) {
    const shelf = SHELVES[k];
    const items = store?.shelves[k] ?? [];
    const kicker = k === "deals" && store?.dealsUnder ? `Under ${naira(store.dealsUnder)}` : shelf.kicker;
    return (
      <div className={wrap}>
        <Title
          kicker={kicker}
          dark={dark}
          action={
            productsHref && shelf.more && items.length >= 4 ? (
              <a href={withQuery(productsHref, shelf.more)} {...pageLink} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
                See all
                <Icon name="arrow" />
              </a>
            ) : undefined
          }
        >
          {shelf.title}
        </Title>
        {/* A row that swipes on phones and fills the width on computers */}
        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 pt-2 @2xl:-mx-8 @2xl:scroll-px-8 @2xl:px-8">
          {items.map((l) => (
            <div key={l.id} className="w-[46%] shrink-0 snap-start @3xl:w-[30%] @5xl:w-[calc((100%-4rem)/5)]">
              <ProductCard l={l} ctx={ctx} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  const grid3 = "grid grid-cols-1 gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3";
  const accentBtn = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--site-accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]";

  switch (k) {
    case "categories":
      return (
        <div className={wrap}>
          <Title kicker="Shop by category" dark={dark}>
            Find what you need
          </Title>
          <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-3 @5xl:grid-cols-4">
            {(store?.categories ?? []).map((cat) => {
              const tile = (
                <>
                  <Img src={cat.photoUrl} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" aria-hidden />
                  <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <span className="block truncate font-bold">{cat.name}</span>
                    <span className="block text-xs text-white/75">
                      {cat.count} product{cat.count === 1 ? "" : "s"}
                    </span>
                  </span>
                </>
              );
              const cls = "group relative block aspect-[4/3] overflow-hidden rounded-3xl";
              return productsHref ? (
                <a key={cat.slug} href={withQuery(productsHref, { category: cat.slug })} {...pageLink} className={cls}>
                  {tile}
                </a>
              ) : (
                <span key={cat.slug} className={cls}>
                  {tile}
                </span>
              );
            })}
          </div>
        </div>
      );

    case "about": {
      const photo = c.galleryPhotos?.[0]?.url;
      return (
        <div className={cn(wrap, "grid grid-cols-1 gap-10", photo && "@5xl:grid-cols-2 @5xl:items-center @5xl:gap-16")}>
          <div className="min-w-0">
            <Title kicker="About" dark={dark}>
              Who we are
            </Title>
            <p className={cn("-mt-4 whitespace-pre-line break-words text-lg leading-relaxed", muted)}>{c.about}</p>
          </div>
          {photo ? <Img src={photo} className="aspect-[4/3] w-full rounded-[28px] object-cover" /> : null}
        </div>
      );
    }

    case "highlights":
      return (
        <div className={cn("relative overflow-hidden py-14", dark ? "bg-white/[0.04]" : "bg-[color-mix(in_srgb,var(--site-accent)_8%,white)]")}>
          <div className={cn(wrap, "grid grid-cols-2 gap-8", c.highlights.length >= 4 ? "@5xl:grid-cols-4" : "@3xl:grid-cols-3")}>
            {c.highlights.map((h) => (
              <div key={`${h.value}${h.label}`} className="min-w-0">
                <p className="text-4xl font-extrabold tracking-[-0.04em] text-[var(--accent-text)] @2xl:text-6xl">
                  <CountUp value={h.value} />
                </p>
                <p className={cn("mt-2 text-sm font-medium", muted)}>{h.label}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "products":
      return (
        <div className={wrap}>
          <Title
            kicker="Shop"
            dark={dark}
            action={
              (page?.total ?? 0) > 8 ? (
                <a href={shopUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
                  See all {page?.total}
                  <Icon name="arrow" />
                </a>
              ) : undefined
            }
          >
            Products
          </Title>
          <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-3 @5xl:grid-cols-4">
            {(page?.listings ?? []).slice(0, 8).map((l) => (
              <a key={l.id} href={`${rezlify}/item/${l.slug}-${l.id}`} target="_blank" rel="noopener noreferrer" className={cn(card, "group overflow-hidden")}>
                <span className="block overflow-hidden">
                  <Img src={l.photo?.url} className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                </span>
                <span className="block p-4">
                  <span className="line-clamp-2 text-sm font-semibold">{l.title}</span>
                  <span className="mt-1.5 block font-bold text-[var(--accent-text)]">{formatNaira(l.price)}</span>
                  {l.canBuyNow ? (
                    <span className={cn("mt-1 inline-flex items-center gap-1 text-[11px]", muted)}>
                      <Icon name="shield" className="h-3 w-3" />
                      Payment protected
                    </span>
                  ) : null}
                </span>
              </a>
            ))}
          </div>
        </div>
      );

    case "services": {
      const a = shop?.artisan;
      const trades = [a?.trade, ...(a?.extraTrades ?? [])].filter(Boolean) as { name: string }[];
      const modes: Record<string, string> = { home: "I come to you", walk_in: "Visit my workshop", drop_off: "Drop it off", online: "Online" };
      return (
        <div className={wrap}>
          <Title kicker="Services" dark={dark}>
            What we do
          </Title>
          <div className={grid3}>
            {trades.map((t, i) => (
              <div key={t.name} className={cn(card, "group relative overflow-hidden p-7")}>
                <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[color-mix(in_srgb,var(--site-accent)_10%,transparent)] transition-transform duration-500 group-hover:scale-150" aria-hidden />
                <span className="relative text-sm font-bold text-[var(--accent-text)]">{String(i + 1).padStart(2, "0")}</span>
                <p className="relative mt-6 text-xl font-bold">{t.name}</p>
                <p className={cn("relative mt-1.5 text-sm", muted)}>{(a?.modes ?? []).map((m) => modes[m] ?? m).join(" · ")}</p>
                {a?.yearsExperience ? <p className={cn("relative mt-1 text-sm", muted)}>{a.yearsExperience}+ years of experience</p> : null}
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {shop?.ranking?.stars ? (
              <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", muted)}>
                <Icon name="star" className="h-4 w-4 text-[var(--accent-text)]" fill />
                {shop.ranking.stars} stars from jobs on Rezlify
              </span>
            ) : null}
            {(shop?.awards ?? []).slice(0, 4).map((w) => (
              <span key={`${w.title}${w.period}`} className="rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] px-3 py-1 text-xs font-semibold text-[var(--accent-text)]">
                🏆 {w.title} · {w.period}
              </span>
            ))}
          </div>
          {c.type === "business" ? <HowItWorks dark={dark} card={card} muted={muted} /> : null}
        </div>
      );
    }

    case "offerings":
      return (
        <div className={wrap}>
          <Title kicker="What we offer" dark={dark}>
            Ways we can help
          </Title>
          <div className={grid3}>
            {c.offerings.map((o, i) => (
              <Reveal key={o.title} delay={i * 80} className="min-w-0">
                <div className={cn(card, "flex h-full flex-col p-7")}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] text-[var(--accent-text)]">
                    <Icon name="spark" className="h-5 w-5" />
                  </span>
                  <p className="mt-5 text-lg font-bold">{o.title}</p>
                  {o.description ? <p className={cn("mt-2 flex-1 break-words text-sm leading-relaxed", muted)}>{o.description}</p> : <span className="flex-1" />}
                  {o.price !== null ? (
                    <p className="mt-6 text-sm">
                      {o.from ? <span className={muted}>From </span> : null}
                      <span className="text-2xl font-extrabold text-[var(--accent-text)]">{naira(o.price)}</span>
                    </p>
                  ) : null}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      );

    case "packages":
      return (
        <div className={wrap}>
          <Title kicker="Packages" dark={dark}>
            Fixed-price offers
          </Title>
          <div className={grid3}>
            {(shop?.packages ?? []).map((p, i) => (
              <div key={p.id} className={cn(card, "relative flex flex-col p-7", i === 0 && "ring-2 ring-[var(--site-accent)]")}>
                {i === 0 ? <span className="absolute -top-3 left-6 rounded-full bg-[var(--site-accent)] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[var(--accent-ink)]">Popular</span> : null}
                <p className="text-lg font-bold">{p.title}</p>
                <p className="mt-2 text-4xl font-extrabold tracking-tight text-[var(--accent-text)]">{naira(p.price)}</p>
                <p className={cn("mt-3 text-sm leading-relaxed", muted)}>{p.description}</p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                  {p.includes.slice(0, 6).map((inc) => (
                    <li key={inc} className="flex gap-2.5">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--site-accent)_15%,transparent)] text-[10px] text-[var(--accent-text)]">✓</span>
                      {inc}
                    </li>
                  ))}
                </ul>
                <p className={cn("mt-5 text-xs", muted)}>
                  Ready in {p.deliveryDays} day{p.deliveryDays === 1 ? "" : "s"} · {p.revisions} round{p.revisions === 1 ? "" : "s"} of changes
                </p>
                <a href={`${shopUrl}#packages`} target="_blank" rel="noopener noreferrer" className={cn(accentBtn, "mt-5 w-full")}>
                  Order on Rezlify
                </a>
              </div>
            ))}
          </div>
        </div>
      );

    case "portfolio": {
      const projects = shop?.portfolio ?? [];
      const feature = c.type === "portfolio";
      const href = (id: number) => (ctx.workHref ? ctx.workHref.replace("{id}", String(id)) : null);
      return (
        <div className={wrap}>
          <Title kicker={feature ? "Selected work" : "Portfolio"} dark={dark}>
            {feature ? `${projects.length} project${projects.length === 1 ? "" : "s"} I'm proud of` : "Work we're proud of"}
          </Title>
          <div className={cn("grid grid-cols-1 gap-5", feature ? "@3xl:grid-cols-2" : "@2xl:grid-cols-2 @5xl:grid-cols-3")}>
            {projects.map((p, i) => {
              const big = feature && i === 0;
              const link = href(p.id);
              const body = (
                <>
                  <span className="relative block overflow-hidden">
                    <Img src={p.photos[0]?.url} alt={p.title} className={cn("w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]", big ? "aspect-[4/3] @3xl:aspect-[21/9]" : "aspect-[4/3]")} />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden />
                    {p.photos.length > 1 ? <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{p.photos.length} photos</span> : null}
                  </span>
                  <span className={cn("block", big ? "p-7" : "p-6")}>
                    {p.trade || p.completedOn ? <span className={cn("block text-xs font-semibold uppercase tracking-wide", muted)}>{[p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ")}</span> : null}
                    <span className={cn("mt-1 block font-bold", big ? "text-2xl" : "text-lg")}>{p.title}</span>
                    {p.description ? <span className={cn("mt-1.5 block text-sm", big ? "line-clamp-3" : "line-clamp-2", muted)}>{p.description}</span> : null}
                    <span className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                      {p.verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
                          <Icon name="shield" className="h-3.5 w-3.5" />
                          Done through Rezlify
                        </span>
                      ) : null}
                      {link ? (
                        <span className="inline-flex items-center gap-1 text-sm font-semibold">
                          View project
                          <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      ) : null}
                    </span>
                  </span>
                </>
              );
              const cls = cn(card, "group block overflow-hidden", big && "@3xl:col-span-2");
              return link ? (
                <a key={p.id} href={link} {...pageLink} className={cls}>
                  {body}
                </a>
              ) : (
                <div key={p.id} className={cls}>
                  {body}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case "gallery":
      return (
        <div className={wrap}>
          <Title kicker="Gallery" dark={dark}>
            A look inside
          </Title>
          <div className="columns-2 gap-4 @3xl:columns-3">
            {(c.galleryPhotos ?? []).map((p, i) => (
              <span key={p.id} className="group mb-4 block break-inside-avoid overflow-hidden rounded-2xl">
                <Img src={p.url} className={cn("w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]", i % 3 === 0 ? "aspect-[3/4]" : i % 3 === 1 ? "aspect-square" : "aspect-[4/3]")} />
              </span>
            ))}
          </div>
        </div>
      );

    case "lawyer": {
      const l = shop?.lawyer;
      return (
        <div className={wrap}>
          <Title kicker="Practice" dark={dark}>
            Areas of practice
          </Title>
          <ul className="flex flex-wrap gap-2.5">
            {(l?.practiceAreas ?? []).map((a) => (
              <li key={a} className={cn(card, "px-5 py-2.5 text-sm font-semibold")}>
                {a}
              </li>
            ))}
          </ul>
          {l ? (
            <p className={cn("mt-6 text-sm", muted)}>
              Called to the Bar in {l.callYear} ({l.yearsAtBar} years) · NBA {l.nbaBranch} branch{l.languages.length ? ` · Speaks ${l.languages.join(", ")}` : ""}
            </p>
          ) : null}
        </div>
      );
    }

    case "testimonials":
      return (
        <div className={wrap}>
          <Title kicker="Testimonials" dark={dark}>
            What our clients say
          </Title>
          <div className="columns-1 gap-5 @2xl:columns-2 @5xl:columns-3">
            {c.testimonials.map((t, i) => (
              <Reveal key={`${t.name}${i}`} delay={(i % 3) * 90} className="mb-5 break-inside-avoid">
                <figure className={cn(card, "relative overflow-hidden p-7")}>
                  <span className="pointer-events-none absolute -right-2 -top-6 font-serif text-[120px] leading-none text-[color-mix(in_srgb,var(--site-accent)_14%,transparent)]" aria-hidden>
                    &rdquo;
                  </span>
                  {t.rating ? <Stars value={t.rating} /> : null}
                  <blockquote className="relative mt-3 break-words text-[16px] leading-relaxed">{t.quote}</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3">
                    {t.photoUrl ? (
                      <Img src={t.photoUrl} className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[color-mix(in_srgb,var(--site-accent)_30%,transparent)]" />
                    ) : (
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--site-accent)_14%,transparent)] font-bold text-[var(--accent-text)]">{t.name.charAt(0)}</span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{t.name}</span>
                      {t.role ? <span className={cn("block truncate text-xs", muted)}>{t.role}</span> : null}
                    </span>
                    {t.social?.url ? (
                      <a href={t.social.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`${t.name} on ${t.social.network}`} className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 transition-colors", dark ? "ring-white/15 hover:bg-white/10" : "ring-black/10 hover:bg-black/[0.04]")}>
                        <Icon name={t.social.network} />
                      </a>
                    ) : null}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      );

    case "reviews": {
      const r = shop?.serviceReviews;
      const avg = r?.summary.average ?? shop?.owner.ratingAvg ?? 0;
      const count = r?.summary.count ?? shop?.owner.ratingCount ?? 0;
      return (
        <div className={wrap}>
          <Title kicker="Verified reviews" dark={dark}>
            Rated on Rezlify
          </Title>
          <div className="grid grid-cols-1 gap-6 @5xl:grid-cols-[300px_1fr]">
            <div className={cn(card, "relative overflow-hidden p-7")}>
              <span className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)]" aria-hidden />
              <p className="relative text-6xl font-extrabold tracking-tight">{avg.toFixed(1)}</p>
              <div className="relative mt-2">
                <Stars value={avg} className="h-5 w-5" />
              </div>
              <p className={cn("relative mt-3 text-sm", muted)}>
                From {count} review{count === 1 ? "" : "s"} by real customers who paid through Rezlify.
              </p>
            </div>
            {r?.latest?.length ? (
              <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
                {r.latest.slice(0, 4).map((rv) => (
                  <figure key={rv.id} className={cn(card, "p-6")}>
                    <Stars value={rv.rating} />
                    {rv.comment ? <blockquote className="mt-2 break-words text-sm leading-relaxed">“{rv.comment}”</blockquote> : null}
                    <figcaption className={cn("mt-3 text-xs font-semibold", muted)}>{rv.reviewer.name}</figcaption>
                  </figure>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    case "faq":
      return (
        <div className={cn(wrap, "max-w-3xl")}>
          <Title kicker="Questions" dark={dark} center>
            Good to know
          </Title>
          <div className="space-y-3">
            {c.faq.map((f, i) => (
              <details key={`${f.q}${i}`} className={cn(card, "group px-6 py-1 hover:translate-y-0")} open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 break-words">{f.q}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] text-[var(--accent-text)] transition-transform duration-300 group-open:rotate-45">
                    <Icon name="plus" className="h-4 w-4" />
                  </span>
                </summary>
                <p className={cn("whitespace-pre-line break-words pb-5 text-[15px] leading-relaxed", muted)}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      );

    case "cta": {
      const cta = c.cta!;
      const button =
        cta.button === "whatsapp" && c.contact.whatsapp
          ? { href: waLink(c.contact.whatsapp), label: "Chat on WhatsApp", icon: "whatsapp" as const }
          : cta.button === "call" && c.contact.phone
            ? { href: `tel:${c.contact.phone}`, label: `Call ${c.contact.phone}`, icon: "phone" as const }
            : cta.button === "book"
              ? { href: `${shopUrl}/book`, label: "Book on Rezlify", icon: "shield" as const }
              : cta.button === "shop"
                ? { href: shopUrl, label: "Shop on Rezlify", icon: "bag" as const }
                : ctx.primary;
      return (
        <div className={cn(wrap, "py-14 @2xl:py-20")}>
          <div className="relative isolate overflow-hidden rounded-[36px] bg-[var(--site-accent)] px-7 py-16 text-center text-[var(--accent-ink)] @2xl:px-16">
            {/* Its own grid and moving light */}
            <span
              className="absolute inset-0 -z-10 opacity-30"
              style={{
                backgroundImage: "linear-gradient(to right, rgb(255 255 255 / .25) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / .25) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
                maskImage: "radial-gradient(ellipse 70% 80% at 50% 50%, #000, transparent 75%)",
                WebkitMaskImage: "radial-gradient(ellipse 70% 80% at 50% 50%, #000, transparent 75%)",
              }}
              aria-hidden
            />
            <span className="sp-motion absolute -right-20 -top-20 -z-10 h-72 w-72 rounded-full bg-white/15 blur-2xl animate-[sp-drift_14s_ease-in-out_infinite]" aria-hidden />
            <span className="sp-motion absolute -bottom-24 -left-16 -z-10 h-72 w-72 rounded-full bg-black/15 blur-2xl animate-[sp-drift2_18s_ease-in-out_infinite]" aria-hidden />
            <h2 className="mx-auto max-w-2xl break-words text-3xl font-extrabold leading-tight tracking-[-0.03em] @2xl:text-5xl">{cta.title}</h2>
            {cta.text ? <p className="mx-auto mt-4 max-w-xl opacity-90">{cta.text}</p> : null}
            <a href={button.href} target="_blank" rel="noopener noreferrer" className="mt-9 inline-flex h-13 items-center gap-2 rounded-full bg-white px-7 py-3.5 text-[15px] font-semibold text-[#141917] shadow-xl transition-transform hover:-translate-y-0.5">
              <Icon name={button.icon} />
              {button.label}
            </a>
          </div>
        </div>
      );
    }

    case "contact": {
      const where = ctx.address ? `${ctx.address}${ctx.place ? `, ${ctx.place}` : ""}` : null;
      return (
        <div className={wrap}>
          <Title kicker="Contact" dark={dark}>
            Let&apos;s talk
          </Title>
          <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {c.contact.whatsapp ? <ContactRow icon="whatsapp" label="WhatsApp" value={c.contact.whatsapp} href={waLink(c.contact.whatsapp)} card={card} /> : null}
            {c.contact.phone ? <ContactRow icon="phone" label="Call" value={c.contact.phone} href={`tel:${c.contact.phone}`} card={card} /> : null}
            {c.contact.email ? <ContactRow icon="mail" label="Email" value={c.contact.email} href={`mailto:${c.contact.email}`} card={card} /> : null}
            {where ? <ContactRow icon="pin" label="Visit" value={where} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`} card={card} /> : null}
            {c.contact.hours ? <ContactRow icon="clock" label="Opening hours" value={c.contact.hours} card={card} /> : null}
          </div>
          <div className="mt-8">
            <Socials c={c} dark={dark} />
          </div>
        </div>
      );
    }
  }
}

/** Quick facts under a business's headline: experience and how they work. */
function businessFacts(shop: ShopPage["shop"] | null | undefined): string[] {
  const a = shop?.artisan;
  if (!a) return [];
  const modes: Record<string, string> = { home: "Comes to you", walk_in: "Workshop visits", drop_off: "Drop-off", online: "Works online" };
  return [a.yearsExperience ? `${a.yearsExperience}+ years` : null, ...(a.modes ?? []).map((m) => modes[m] ?? null), "Pay safely on Rezlify"].filter(Boolean).slice(0, 4) as string[];
}

/** "2026-09" → "September 2026". */
function monthLabel(ym: string | null): string | null {
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return null;
  return new Date(y, m - 1, 1).toLocaleDateString("en-NG", { month: "long", year: "numeric" });
}

/** How booking works, in three steps, so customers know their money is safe. */
function HowItWorks({ dark, card, muted }: { dark: boolean; card: string; muted: string }) {
  const steps = [
    ["Tell us what you need", "Book on Rezlify or chat first. Share photos and when you need it done."],
    ["Agree the price", "We send a clear quote. You pay through Rezlify and the money is held safely."],
    ["Job done, then we're paid", "Once you're happy, the money is released. Something wrong? Rezlify steps in."],
  ];
  return (
    <div className="mt-14">
      <p className={cn("text-xs font-bold uppercase tracking-[0.18em]", dark ? "text-white/50" : "text-black/45")}>How it works</p>
      <ol className="mt-4 grid grid-cols-1 gap-4 @3xl:grid-cols-3">
        {steps.map(([t, d], i) => (
          <li key={t} className={cn(card, "relative p-6 hover:translate-y-0")}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--site-accent)] text-sm font-bold text-[var(--accent-ink)]">{i + 1}</span>
            <p className="mt-4 font-bold">{t}</p>
            <p className={cn("mt-1 text-sm leading-relaxed", muted)}>{d}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One portfolio project: every photo, the story, and other work. */
function WorkView({ ctx, wrap, project: p, homeHref, others }: { ctx: Ctx; wrap: string; project: PortfolioProject; homeHref: string; others: PortfolioProject[] }) {
  const { dark, primary, offersServices, shopUrl, framed } = ctx;
  const muted = dark ? "text-white/60" : "text-black/55";
  const pageLink = framed ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const meta = [p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ");
  const [first, ...rest] = p.photos;

  return (
    <article className={cn(wrap, "py-10 @2xl:py-14")}>
      <a href={`${homeHref}#portfolio`} className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", muted)}>
        <Icon name="back" className="h-4 w-4" />
        All work
      </a>
      {meta ? <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-text)]">{meta}</p> : null}
      <h1 className="mt-3 max-w-4xl break-words text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] @2xl:text-6xl">{p.title}</h1>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {p.verified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-text)]">
            <Icon name="shield" className="h-3.5 w-3.5" />
            Done for a customer through Rezlify
          </span>
        ) : null}
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className={cn("inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline", muted)}>
            {p.linkHost ?? "See it live"}
            <Icon name="arrow" className="h-4 w-4" />
          </a>
        ) : null}
      </div>

      {first ? <Img src={first.url} alt={p.title} className="mt-10 aspect-[4/3] w-full rounded-[28px] object-cover @3xl:aspect-[16/9]" /> : null}

      <div className="mt-10 grid grid-cols-1 gap-10 @5xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {p.description ? <p className={cn("whitespace-pre-line break-words text-lg leading-relaxed", dark ? "text-white/80" : "text-black/70")}>{p.description}</p> : null}
          {rest.length ? (
            <div className="mt-10 columns-1 gap-4 @2xl:columns-2">
              {rest.map((ph) => (
                <Img key={ph.id} src={ph.url} alt={p.title} className="mb-4 w-full break-inside-avoid rounded-2xl object-cover" />
              ))}
            </div>
          ) : null}
        </div>
        <aside className="min-w-0">
          <div className={cn(cardClass(dark), "sticky top-24 p-6 hover:translate-y-0")}>
            <p className="font-bold">Want something like this?</p>
            <p className={cn("mt-1 text-sm", muted)}>Tell us what you need. You pay through Rezlify, and the money is only released when you&apos;re happy.</p>
            <a href={primary.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--site-accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]">
              <Icon name={primary.icon} />
              {primary.label}
            </a>
            {offersServices && primary.icon !== "shield" ? (
              <a href={`${shopUrl}/book`} target="_blank" rel="noopener noreferrer" className={cn("mt-2 inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold ring-1", dark ? "ring-white/20" : "ring-black/15")}>
                Book on Rezlify
              </a>
            ) : null}
          </div>
        </aside>
      </div>

      {others.length && ctx.workHref ? (
        <div className="mt-16">
          <p className={cn("text-xs font-bold uppercase tracking-[0.18em]", muted)}>More work</p>
          <div className="mt-4 grid grid-cols-2 gap-4 @3xl:grid-cols-3">
            {others.slice(0, 3).map((o) => (
              <a key={o.id} href={ctx.workHref!.replace("{id}", String(o.id))} {...pageLink} className={cn(cardClass(dark), "group block overflow-hidden")}>
                <span className="block overflow-hidden">
                  <Img src={o.photos[0]?.url} alt={o.title} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                </span>
                <span className="block truncate p-4 text-sm font-semibold">{o.title}</span>
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

/** A product. Buying happens on Rezlify, so the money is held safely until it arrives. */
function ProductCard({ l, ctx }: { l: ListingSummary; ctx: Ctx }) {
  const muted = ctx.dark ? "text-white/60" : "text-black/55";
  const cart = ctx.cart;
  const inCart = Boolean(cart?.lines.some((x) => x.id === l.id));
  const link = (
    <a href={`${ctx.rezlify}/item/${l.slug}-${l.id}`} target="_blank" rel="noopener noreferrer" className={cn(cardClass(ctx.dark), "group block h-full overflow-hidden")}>
      <span className="relative block overflow-hidden">
        <Img src={l.photo?.url} alt={l.title} className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
        {l.canBuyNow ? (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--site-accent)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-ink)] shadow">
            <Icon name="bolt" className="h-3 w-3" fill />
            Buy now
          </span>
        ) : null}
      </span>
      <span className="block p-4">
        <span className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5">{l.title}</span>
        <span className="mt-1.5 block font-bold text-[var(--accent-text)]">{formatNaira(l.price)}</span>
        <span className={cn("mt-1 block truncate text-[11px]", muted)}>{l.canBuyNow ? "Payment protected" : l.isNegotiable ? "Price can be discussed" : l.category.name}</span>
      </span>
    </a>
  );
  if (!cart || !l.canBuyNow) return link;

  // Buy now products go in the cart (one payment for everything from this store).
  return (
    <div className="relative h-full">
      {link}
      <span className="pointer-events-none absolute inset-x-0 top-0 block aspect-square">
        <span className="pointer-events-auto">
          <AddToCart
            added={inCart}
            onAdd={() => (inCart || cart.full ? ctx.openCart() : cart.add(l.id))}
          />
        </span>
      </span>
    </div>
  );
}

/** All of a store's products: search, categories, sorting and pages of 24. */
function ProductsView({ ctx, wrap, result, query, homeHref, productsHref }: { ctx: Ctx; wrap: string; result: StoreProducts | null; query: ProductQuery; homeHref: string; productsHref: string }) {
  const { dark } = ctx;
  const formRef = useRef<HTMLFormElement>(null);
  const muted = dark ? "text-white/60" : "text-black/55";
  const [action, existing = ""] = productsHref.split("?");
  const preview = new URLSearchParams(existing).get("preview");
  const items = result?.data ?? [];
  const meta = result?.meta;
  const categories = result?.categories ?? [];
  const current = { q: query.q, category: query.category, sort: query.sort, buy_now: query.buy_now };
  const link = (values: Record<string, string | null | undefined>) => withQuery(productsHref, { ...current, page: null, ...values });
  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-semibold ring-1 transition-colors",
      active ? "bg-[var(--site-accent)] text-[var(--accent-ink)] ring-transparent" : dark ? "ring-white/15 hover:bg-white/5" : "bg-white ring-black/10 hover:bg-black/[0.03]",
    );
  const field = cn("h-11 min-w-0 rounded-full px-4 text-sm outline-none ring-1 focus:ring-2 focus:ring-[var(--site-accent)]", dark ? "bg-white/[0.06] ring-white/15 placeholder:text-white/40" : "bg-white ring-black/10 placeholder:text-black/40");
  const filtered = Boolean(query.q || query.category || query.buy_now);
  const categoryName = categories.find((x) => x.slug === query.category)?.name;

  return (
    <section className={cn(wrap, "py-10 @2xl:py-14")}>
      <a href={homeHref} className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", muted)}>
        <Icon name="back" className="h-4 w-4" />
        Back to home
      </a>
      <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] @2xl:text-5xl">{categoryName ?? (query.buy_now ? "Buy now" : "All products")}</h1>
      <p className={cn("mt-2 text-sm", muted)}>{meta ? `${meta.total.toLocaleString("en-NG")} product${meta.total === 1 ? "" : "s"}${query.q ? ` for “${query.q}”` : ""}` : "We couldn't load the products. Please refresh."}</p>

      <form ref={formRef} action={action} method="get" className="mt-6 flex flex-col gap-3 @2xl:flex-row">
        {preview ? <input type="hidden" name="preview" value={preview} /> : null}
        {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
        {query.buy_now ? <input type="hidden" name="buy_now" value="1" /> : null}
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search products</span>
          <Icon name="search" className={cn("pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2", muted)} />
          <input name="q" defaultValue={query.q ?? ""} maxLength={80} placeholder="Search products" className={cn(field, "w-full pl-10")} />
        </label>
        <div className="flex gap-3">
          <label className="flex min-w-0 flex-1 items-center gap-2 @2xl:flex-none">
            <span className={cn("shrink-0 text-sm", muted)}>Sort</span>
            <select name="sort" defaultValue={query.sort ?? "newest"} onChange={() => formRef.current?.requestSubmit()} className={cn(field, "w-full pr-8")}>
              {PRODUCT_SORTS.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[var(--site-accent)] px-6 text-sm font-semibold text-[var(--accent-ink)]">
            Search
          </button>
        </div>
      </form>

      {categories.length > 1 || query.buy_now ? (
        <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 @2xl:mx-0 @2xl:flex-wrap @2xl:px-0">
          <a href={link({ category: null, buy_now: null })} className={chip(!query.category && !query.buy_now)}>
            All
          </a>
          <a href={link({ buy_now: query.buy_now ? null : "1" })} className={chip(Boolean(query.buy_now))}>
            Buy now
          </a>
          {categories.map((cat) => (
            <a key={cat.slug} href={link({ category: cat.slug })} className={chip(query.category === cat.slug)}>
              {cat.name}
              <span className="ml-1.5 opacity-60">{cat.count}</span>
            </a>
          ))}
        </div>
      ) : null}

      {items.length ? (
        <div className="mt-8 grid grid-cols-2 gap-4 @3xl:grid-cols-3 @5xl:grid-cols-4">
          {items.map((l) => (
            <ProductCard key={l.id} l={l} ctx={ctx} />
          ))}
        </div>
      ) : meta ? (
        <div className={cn("mt-8 rounded-3xl px-6 py-16 text-center ring-1", dark ? "ring-white/10" : "ring-black/[0.07]")}>
          <p className="font-bold">Nothing here yet</p>
          <p className={cn("mt-1 text-sm", muted)}>{filtered ? "Try another word or category." : "New products will show here."}</p>
          {filtered ? (
            <a href={withQuery(productsHref, { q: null, category: null, buy_now: null, sort: null, page: null })} className="mt-5 inline-flex h-10 items-center rounded-full bg-[var(--site-accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]">
              See all products
            </a>
          ) : null}
        </div>
      ) : null}

      {meta && meta.last_page > 1 ? (
        <nav className="mt-10 flex items-center justify-center gap-3 text-sm font-semibold" aria-label="Pages">
          {meta.current_page > 1 ? (
            <a href={withQuery(link({}), { page: meta.current_page - 1 > 1 ? String(meta.current_page - 1) : null })} className={chip(false)}>
              Previous
            </a>
          ) : null}
          <span className={muted}>
            Page {meta.current_page} of {meta.last_page}
          </span>
          {meta.current_page < meta.last_page ? (
            <a href={withQuery(link({}), { page: String(meta.current_page + 1) })} className={chip(false)}>
              Next
            </a>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}

function Socials({ c, dark, small = false }: { c: SiteContent; dark: boolean; small?: boolean }) {
  const socials = (Object.entries(c.socials) as [SocialKey, string | null][]).filter(([, v]) => v);
  if (!socials.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {socials.map(([key, url]) => (
        <a key={key} href={url!} target="_blank" rel="noopener noreferrer" aria-label={key} className={cn("flex items-center justify-center rounded-full ring-1 transition-all hover:-translate-y-0.5", small ? "h-8 w-8" : "h-11 w-11", dark ? "ring-white/15 hover:bg-white/10" : "ring-black/10 hover:bg-black/[0.04]")}>
          <Icon name={key} className={small ? "h-4 w-4" : "h-5 w-5"} />
        </a>
      ))}
    </div>
  );
}

/** One way to get in touch. Long values (addresses, emails) wrap instead of pushing past the screen. */
function ContactRow({ icon, label, value, href, card }: { icon: IconName; label: string; value: string; href?: string; card: string }) {
  const body = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] text-[var(--accent-text)]">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wide opacity-55">{label}</span>
        <span className="block break-words font-semibold [overflow-wrap:anywhere]">{value}</span>
      </span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(card, "flex items-center gap-4 p-5")}>
      {body}
    </a>
  ) : (
    <div className={cn(card, "flex items-center gap-4 p-5")}>{body}</div>
  );
}

function navLabel(k: SiteSection): string {
  return (
    {
      categories: "Categories",
      featured: "Featured",
      new: "New",
      hot: "Hot",
      deals: "Deals",
      buynow: "Buy now",
      popular: "Popular",
      about: "About",
      highlights: "",
      products: "Products",
      services: "Services",
      packages: "Packages",
      offerings: "Offers",
      portfolio: "Work",
      gallery: "Gallery",
      lawyer: "Practice",
      testimonials: "Testimonials",
      reviews: "Reviews",
      faq: "FAQ",
      cta: "",
      contact: "Contact",
    } as Record<string, string>
  )[k] ?? "";
}

/** Sections with nothing in them yet (no products, no testimonials…) don't show. */
function hasContent(k: SiteSection, ctx: Ctx): boolean {
  const { c, page, store } = ctx;
  const s = page?.shop;
  if (isShelf(k)) return (store?.shelves[k]?.length ?? 0) > 0;
  // A store's own sections are drawn by the store (components/store).
  if (k.startsWith("col:")) return false;
  switch (k) {
    case "categories":
      return (store?.categories.length ?? 0) > 1;
    case "about":
      return Boolean(c.about?.trim());
    case "highlights":
      return (c.highlights?.length ?? 0) > 0;
    case "products":
      return (page?.listings.length ?? 0) > 0;
    case "services":
      return Boolean(s?.artisan);
    case "packages":
      return (s?.packages?.length ?? 0) > 0;
    case "offerings":
      return (c.offerings?.length ?? 0) > 0;
    case "portfolio":
      return (s?.portfolio?.length ?? 0) > 0;
    case "gallery":
      return (c.galleryPhotos?.length ?? 0) > 0;
    case "lawyer":
      return Boolean(s?.lawyer);
    case "testimonials":
      return (c.testimonials?.length ?? 0) > 0;
    case "reviews":
      return (s?.serviceReviews?.summary.count ?? s?.owner.ratingCount ?? 0) > 0;
    case "faq":
      return (c.faq?.length ?? 0) > 0;
    case "cta":
      return Boolean(c.cta?.title);
    case "contact":
      return true;
    default:
      return false;
  }
}
