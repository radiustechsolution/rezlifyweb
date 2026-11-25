"use client";

/* eslint-disable @next/next/no-img-element -- photos come from several hosts and must work on any domain */

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { useCart } from "@/lib/cart";
import type { ShopPage } from "@/lib/server/shops";
import type { SiteContent, SitePublic, StoreFeed, StoreLook } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { accentVars, readable } from "@/lib/color";
import { cn } from "@/lib/utils";
import type { useWishlist, WishItem } from "@/lib/wishlist";

/**
 * Shared pieces of a store webpage: the three looks, icons, photos, links and the product card.
 * Colours are CSS variables on the store's root (--st-*), so one set of parts draws every look.
 */

/* ---------------------------------- looks ---------------------------------- */

export type LookTokens = { bg: string; surface: string; ink: string; muted: string; line: string; soft: string; footer: string; footerInk: string; button: string; buttonInk: string };

/** Each look's palette. The business's accent colour is added on top (--st-accent). */
export function lookTokens(look: StoreLook, accent: string): LookTokens {
  switch (look) {
    case "boutique":
      return { bg: "#FBF4EA", surface: "#FFFCF7", ink: "#3A2418", muted: "#7B6656", line: "#E6D6C3", soft: "#F3E7D7", footer: "#3A2418", footerInk: "#F6EBDD", button: "#3A2418", buttonInk: "#FFFCF7" };
    case "mega":
      return { bg: "#F1F1F3", surface: "#FFFFFF", ink: "#17171B", muted: "#6B6B76", line: "#E3E3E8", soft: "#F7F7F9", footer: "#17171B", footerInk: "#EDEDF0", button: accent, buttonInk: readable(accent).ink };
    default:
      return { bg: "#FFFFFF", surface: "#FFFFFF", ink: "#0F0F10", muted: "#6B6F76", line: "#E7E7EA", soft: "#F5F5F6", footer: "#0F0F10", footerInk: "#F2F2F3", button: "#0F0F10", buttonInk: "#FFFFFF" };
  }
}

export function tokenStyle(t: LookTokens, accent: string): React.CSSProperties {
  return {
    ["--st-bg" as string]: t.bg,
    ["--st-surface" as string]: t.surface,
    ["--st-ink" as string]: t.ink,
    ["--st-muted" as string]: t.muted,
    ["--st-line" as string]: t.line,
    ["--st-soft" as string]: t.soft,
    ["--st-footer" as string]: t.footer,
    ["--st-footer-ink" as string]: t.footerInk,
    ["--st-button" as string]: t.button,
    ["--st-button-ink" as string]: t.buttonInk,
    ["--st-accent" as string]: accent,
    ["--site-accent" as string]: accent,
    ...accentVars(accent),
  };
}

/** Headings: an elegant serif for Boutique, the site's sans for the others. */
export const serif = "font-[family-name:var(--font-store-serif),Georgia,serif] font-normal";

/* ---------------------------------- icons ---------------------------------- */

const paths = {
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4.5 4.5",
  bag: "M6 8h12l-1 12H7L6 8Zm3 0V6.5a3 3 0 0 1 6 0V8",
  heart: "M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6.2 5 5 0 0 1 21.2 11C19 15.6 12 20 12 20Z",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  arrow: "M5 12h14M13 6l6 6-6 6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
  shield: "M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Zm-3 9 2 2 4-4",
  truck: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z",
  chat: "M4 20l1.3-4A8 8 0 1 1 8 19L4 20Z",
  whatsapp: "M4 20l1.3-4A8 8 0 1 1 8 19L4 20Zm5-12c0 4 3 7 7 7l1-2-2.5-1-1 1c-1.2-.5-2-1.3-2.5-2.5l1-1L11 7 9 8Z",
  phone: "M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  pin: "M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6l1-7Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2",
  calendar: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  home: "M4 11l8-7 8 7M6 9.5V20h12V9.5",
  quote: "M9 7H5v6h4v4l-2 2M19 7h-4v6h4v4l-2 2",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z",
  check: "M5 12l5 5 9-10",
  tag: "M3 12V4h8l10 10-8 8L3 12Zm5-4h.01",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01",
  tiktok: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.3 4.4 5 4.6",
  facebook: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z",
  x: "M4 4l16 16M20 4 4 20",
  youtube: "M3 8.5C3 6.6 4.6 5 6.5 5h11C19.4 5 21 6.6 21 8.5v7c0 1.9-1.6 3.5-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5v-7ZM10 9v6l5-3-5-3Z",
  linkedin: "M5 9v10M5 5v.01M10 19v-6a3 3 0 0 1 6 0v6M10 9v10",
  telegram: "M21 4 3 11l6 2 2 6 3-4 5 4 2-15ZM9 13l8-6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
} as const;
export type IconName = keyof typeof paths;

export function Icon({ name, className = "h-5 w-5", fill = false, stroke = 1.6 }: { name: IconName; className?: string; fill?: boolean; stroke?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

/** A photo that falls back to a calm block when it can't load. */
export function Img({ src, alt = "", className, style }: { src: string | null | undefined; alt?: string; className?: string; style?: React.CSSProperties }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setFailed(false);
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0 && src) setFailed(true);
  }, [src]);
  if (!src || failed) return <span className={cn("block bg-[var(--st-soft)]", className)} aria-hidden />;
  return <img ref={ref} src={src} alt={alt} className={className} style={style} onError={() => setFailed(true)} referrerPolicy="no-referrer" loading="lazy" />;
}

export const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
export const nairaWhole = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/* --------------------------------- context --------------------------------- */

export type StoreLinks = {
  home: string;
  products: (q?: Record<string, string | null | undefined>) => string;
  product: (l: { id: string; slug: string }) => string;
  /** Product pages live on the store (else they open on Rezlify). */
  productOnStore: boolean;
  /** Where a banner or the announcement goes. */
  target: (link: string | null) => string | null;
  /** The store's own simple pages: "track", "policies/returns"… */
  page: (path: string) => string;
};

export type StoreCtx = {
  look: StoreLook;
  content: SiteContent;
  site: Pick<SitePublic, "shop"> & { name?: string | null };
  page: ShopPage | null;
  store: StoreFeed | null;
  rezlify: string;
  links: StoreLinks;
  framed: boolean;
  compact: boolean;
  /** Showing the home page (not products, a product or a simple page). */
  home: boolean;
  cart: ReturnType<typeof useCart> | null;
  wish: ReturnType<typeof useWishlist> | null;
  openBag: () => void;
  openWish: () => void;
  quickAdd: (l: ListingSummary) => void;
};

export const Store = createContext<StoreCtx | null>(null);
export function useStore(): StoreCtx {
  const ctx = useContext(Store);
  if (!ctx) throw new Error("useStore outside a store");
  return ctx;
}

export function wishItem(l: ListingSummary): WishItem {
  return { id: l.id, slug: l.slug, title: l.title, price: l.price, photoUrl: l.photo?.url ?? null, canBuyNow: l.canBuyNow };
}

/* ------------------------------- section title ------------------------------ */

/** "New Arrivals" with the last word in italics (Boutique), or a label and a title (others). */
export function SectionTitle({ kicker, title, action }: { kicker?: string; title: string; action?: { href: string; label: string } | null }) {
  const { look, framed } = useStore();
  const linkProps = framed ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const words = title.split(" ");
  const last = words.pop();

  if (look === "boutique") {
    return (
      <div className="mb-8 flex items-end justify-between gap-4 @3xl:mb-12">
        <h2 className={cn(serif, "text-[34px] leading-[1.05] tracking-[-0.01em] text-[var(--st-ink)] @3xl:text-6xl")}>
          {words.join(" ")} {words.length ? <em>{last}</em> : last}
        </h2>
        {action ? (
          <a href={action.href} {...linkProps} className="hidden h-12 shrink-0 items-center border border-[var(--st-ink)] px-7 text-[12px] font-semibold uppercase tracking-[0.22em] text-[var(--st-ink)] transition-colors hover:bg-[var(--st-ink)] hover:text-[var(--st-bg)] @2xl:inline-flex">
            {action.label}
          </a>
        ) : null}
      </div>
    );
  }

  if (look === "mega") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-t-xl bg-[var(--st-accent)] px-4 py-3 text-[var(--accent-ink)]">
        <h2 className="text-[15px] font-bold @3xl:text-lg">{title}</h2>
        {action ? (
          <a href={action.href} {...linkProps} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold">
            {action.label}
            <Icon name="right" className="h-4 w-4" />
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mb-6 flex items-end justify-between gap-4 @3xl:mb-8">
      <div>
        {kicker ? <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--st-muted)]">{kicker}</p> : null}
        <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[var(--st-ink)] @3xl:text-[32px]">{title}</h2>
      </div>
      {action ? (
        <a href={action.href} {...linkProps} className="shrink-0 border-b border-[var(--st-ink)] pb-0.5 text-sm font-medium text-[var(--st-ink)]">
          {action.label}
        </a>
      ) : null}
    </div>
  );
}

/* ------------------------------- product card ------------------------------- */

const CONDITIONS: Record<string, string> = { brand_new: "Brand new", foreign_used: "Foreign used", nigerian_used: "Used", refurbished: "Refurbished", faulty: "For parts" };

/** "Brand new", "Foreign used"… (or what the category calls it). */
export function conditionText(l: ListingSummary): string | null {
  return l.conditionLabel || CONDITIONS[l.condition] || null;
}

/** A product: photo, name, price, and Add to bag (or why it can't be bought here). */
export function ProductCard({ l, index }: { l: ListingSummary; index?: number }) {
  const { look, links, wish, cart, quickAdd, framed } = useStore();
  const href = links.product(l);
  const newTab = framed || !links.productOnStore;
  const linkProps = newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const saved = wish?.has(l.id) ?? false;
  const inBag = cart?.lines.some((x) => x.id === l.id) ?? false;
  // Sold out only when there's no stock left. In stock but not payable online (e.g. the seller isn't
  // verified yet): shown normally, with "Ask about it" instead of Add to bag.
  const soldOut = l.inStock === false;
  const offline = !soldOut && !l.canBuyNow;
  const condition = conditionText(l);
  const specs = (l.highlights ?? []).filter(Boolean).slice(0, 2);

  const heart = wish ? (
    <button
      type="button"
      onClick={() => wish.toggle(wishItem(l))}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={saved}
      className={cn(
        "absolute z-10 flex items-center justify-center rounded-full transition-transform active:scale-90",
        look === "minimal"
          ? "right-2.5 top-2.5 h-9 w-9 bg-white/90 text-[var(--st-ink)]"
          : look === "mega"
            ? "right-2 top-2 h-8 w-8 bg-white text-[var(--st-ink)] shadow-[0_1px_4px_rgb(0_0_0/0.15)]"
            : "left-3 top-3 h-10 w-10 bg-[var(--st-surface)]/90 text-[var(--st-ink)]",
      )}
    >
      <Icon name="heart" className={cn(look === "mega" ? "h-4 w-4" : "h-[18px] w-[18px]", saved && "text-[#E0465E]")} fill={saved} />
    </button>
  ) : null;

  const action =
    soldOut || offline ? (
      <a href={href} {...linkProps} className={btnClass(look, "ghost")}>
        {soldOut ? null : <Icon name="chat" className="h-4 w-4" />}
        {soldOut ? "View details" : "Ask about it"}
      </a>
    ) : cart ? (
      <button type="button" onClick={() => quickAdd(l)} className={btnClass(look, inBag ? "ghost" : "solid")}>
        <Icon name={inBag ? "check" : "bag"} className="h-4 w-4" />
        {inBag ? "In your bag" : "Add to bag"}
      </button>
    ) : framed ? (
      // The builder's preview: the button as visitors will see it (the bag works on the live page).
      <span title="Works on your live page" className={cn(btnClass(look, "solid"), "cursor-default")}>
        <Icon name="bag" className="h-4 w-4" />
        Add to bag
      </span>
    ) : (
      <a href={href} {...linkProps} className={btnClass(look, "solid")}>
        <Icon name="bag" className="h-4 w-4" />
        Buy now
      </a>
    );

  if (look === "boutique") {
    return (
      <div className="group relative flex h-full flex-col">
        {index !== undefined ? <span className={cn(serif, "mb-1.5 text-[13px] text-[var(--st-ink)]")}>{String(index + 1).padStart(2, "0")}</span> : null}
        <div className="relative overflow-hidden bg-[var(--st-soft)]">
          {heart}
          <a href={href} {...linkProps} className="block">
            <Img src={l.photo?.url} alt={l.title} className={cn("aspect-[4/5] w-full object-cover transition-transform duration-[900ms] group-hover:scale-[1.04]", soldOut && "opacity-60")} />
          </a>
          {soldOut ? (
            <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[var(--st-ink)]/80 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--st-bg)]">
              Sold out
            </span>
          ) : condition ? (
            <span className="pointer-events-none absolute bottom-3 left-3 bg-[var(--st-surface)]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--st-ink)]">{condition}</span>
          ) : null}
        </div>
        {l.brand ? <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--st-muted)]">{l.brand}</p> : null}
        <a href={href} {...linkProps} className={cn(serif, l.brand ? "mt-1.5" : "mt-4", "line-clamp-2 text-[20px] leading-snug text-[var(--st-ink)] @3xl:text-[22px]", soldOut && "opacity-70")}>
          {l.title}
        </a>
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
          <p className="text-[15px] font-bold tracking-wide text-[var(--st-ink)]">{naira(l.price)}</p>
          {l.isNegotiable && !soldOut ? <p className="text-[12px] italic text-[var(--st-muted)]">Negotiable</p> : null}
        </div>
        <div className="mt-3">{action}</div>
      </div>
    );
  }

  if (look === "mega") {
    return (
      <div className="group relative flex h-full flex-col overflow-hidden rounded-xl bg-[var(--st-surface)] ring-1 ring-[var(--st-line)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgb(0_0_0/0.3)] hover:ring-transparent">
        {heart}
        <a href={href} {...linkProps} className="relative block overflow-hidden bg-white">
          {/* Product shots are shown whole (no cropping), like a big online store. */}
          <Img src={l.photo?.url} alt={l.title} className={cn("aspect-square w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.05]", soldOut && "opacity-40 grayscale")} />
          <span className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
            {soldOut ? (
              <span className="rounded-md bg-[var(--st-ink)] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Sold out</span>
            ) : condition ? (
              <span className="rounded-md bg-[var(--st-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--st-ink)] ring-1 ring-[var(--st-line)]">{condition}</span>
            ) : null}
          </span>
        </a>
        <div className="flex flex-1 flex-col border-t border-[var(--st-line)] px-3 pb-3 pt-2.5">
          {l.brand ? <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-[var(--st-muted)]">{l.brand}</p> : null}
          <a href={href} {...linkProps} className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-[13.5px] leading-5 text-[var(--st-ink)] hover:text-[var(--accent-text)]">
            {l.title}
          </a>
          {specs.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {specs.map((s) => (
                <span key={s} className="rounded bg-[var(--st-soft)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--st-muted)]">
                  {s}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <p className="text-[18px] font-extrabold tracking-tight text-[var(--st-ink)]">{naira(l.price)}</p>
            {l.isNegotiable && !soldOut ? <p className="text-[11px] font-medium text-[var(--st-muted)]">Negotiable</p> : null}
          </div>
          <p className={cn("mt-1 flex items-center gap-1 text-[11px] font-medium", l.canBuyNow && !soldOut ? "text-[#0F7A43]" : "text-[var(--st-muted)]")}>
            <Icon name={l.canBuyNow && !soldOut ? "shield" : "pin"} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{l.canBuyNow && !soldOut ? "Payment protected" : [l.location.city, l.location.state].filter(Boolean).join(", ")}</span>
          </p>
          <div className="mt-auto pt-3">{action}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative flex h-full flex-col">
      <div className="relative overflow-hidden bg-[var(--st-soft)]">
        {heart}
        <a href={href} {...linkProps} className="block">
          <Img src={l.photo?.url} alt={l.title} className={cn("aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]", soldOut && "opacity-60")} />
        </a>
        {soldOut ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 bg-white px-2 py-1 text-[11px] font-medium text-[var(--st-ink)]">Sold out</span>
        ) : condition ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 bg-white/90 px-2 py-1 text-[11px] font-medium text-[var(--st-ink)]">{condition}</span>
        ) : null}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <a href={href} {...linkProps} className="line-clamp-2 text-[14px] leading-5 text-[var(--st-ink)] hover:underline hover:underline-offset-4">
          {l.title}
        </a>
        <p className="shrink-0 text-[14px] font-semibold text-[var(--st-ink)]">{naira(l.price)}</p>
      </div>
      <p className="mt-1 truncate text-[12px] text-[var(--st-muted)]">
        {[l.brand, ...specs, l.isNegotiable && !soldOut ? "Negotiable" : null].filter(Boolean).join(" · ") || l.category.name}
      </p>
      <div className="mt-auto pt-3">{action}</div>
    </div>
  );
}

/** Buttons in each look's style. */
export function btnClass(look: StoreLook, kind: "solid" | "ghost", size: "md" | "lg" = "md") {
  const h = size === "lg" ? "h-14" : look === "mega" ? "h-9" : "h-12";
  if (look === "boutique") {
    return cn(
      "inline-flex w-full items-center justify-center gap-2.5 border text-[12px] font-semibold uppercase tracking-[0.24em] transition-colors",
      h,
      kind === "solid" ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-bg)] hover:bg-transparent hover:text-[var(--st-ink)]" : "border-[var(--st-line)] text-[var(--st-ink)] hover:border-[var(--st-ink)]",
    );
  }
  if (look === "mega") {
    return cn(
      "inline-flex w-full items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition-colors",
      h,
      kind === "solid" ? "bg-[var(--st-accent)] text-[var(--accent-ink)] hover:brightness-110" : "bg-[var(--st-soft)] text-[var(--st-ink)] ring-1 ring-[var(--st-line)]",
    );
  }
  return cn(
    "inline-flex w-full items-center justify-center gap-2 text-[13px] font-medium transition-colors",
    h,
    kind === "solid" ? "bg-[var(--st-ink)] text-white hover:bg-black/80" : "border border-[var(--st-line)] text-[var(--st-ink)] hover:border-[var(--st-ink)]",
  );
}

/** Products in a grid sized for each look. */
export function ProductGrid({ items, numbered = false, dense = false }: { items: ListingSummary[]; numbered?: boolean; dense?: boolean }) {
  const { look } = useStore();
  return (
    <div
      className={cn(
        "grid",
        look === "mega"
          ? cn("grid-cols-2 gap-2 @2xl:grid-cols-3 @2xl:gap-3 @5xl:grid-cols-5", dense && "@5xl:grid-cols-6")
          : look === "boutique"
            ? "grid-cols-2 gap-x-4 gap-y-12 @3xl:grid-cols-3 @3xl:gap-x-8 @5xl:grid-cols-4 @5xl:gap-x-10"
            : "grid-cols-2 gap-x-3 gap-y-10 @3xl:grid-cols-3 @3xl:gap-x-5 @5xl:grid-cols-4",
      )}
    >
      {items.map((l, i) => (
        <ProductCard key={l.id} l={l} index={numbered ? i : undefined} />
      ))}
    </div>
  );
}
