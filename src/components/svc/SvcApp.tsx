"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { BrandLogo } from "@/components/sites/BrandLogo";
import { EditPhoto, EditText, Editable, ItemTools, SectionEdit } from "@/components/sites/SectionEdit";
import { Biz, Icon, Img, naira, newTab, QUICK_ICONS, Stars, useBiz, type BizCtx } from "@/components/biz/kit";
import { brandOf } from "@/lib/brand-mark";
import { accentVars, onDark, readable } from "@/lib/color";
import { fontsHref, styleClass, styleOf, styleVars, type SiteStyle } from "@/lib/site-style";
import { isAsked } from "@/lib/bookings";
import { shrinkImage } from "@/lib/shrink-image";
import { SiteError, sendSiteRequest, type Handover, type PriceList, type SiteSection, type SiteTemplate } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TEMPLATES, type HeroDesign, type TemplateSpec } from "./templates";
import { serviceList, tradesOf, type SvcView } from "./pages";
import { SvcPageView } from "./SvcPages";

/**
 * A business website drawn from the section library, in one of the Services templates
 * (Clean, Bold, Booking). Each section has a few designs; the template picks one, and the owner
 * can swap it. The owner's style choices (fonts, corners, buttons, texture, spacing) sit on top of
 * the template's own.
 *
 * Everything reads CSS variables on the root (--sv-* colours, --rz-* style), and the layout follows
 * the page's own width (container queries), so the builder's preview matches a real phone.
 */

/** view: one of the website's own pages (null on the home page). */
type Svc = { spec: TemplateSpec; template: SiteTemplate; hero: HeroDesign; design: (k: SiteSection) => string; view: SvcView | null };
const SvcCtx = createContext<Svc | null>(null);
export function useSvc(): Svc {
  const v = useContext(SvcCtx);
  if (!v) throw new Error("useSvc outside SvcApp");
  return v;
}

export const WRAP = "mx-auto w-full max-w-[1200px] px-5 @3xl:px-8";
export const SECTION = "scroll-mt-20 py-[calc(var(--rz-sec)*0.67)] @3xl:py-[var(--rz-sec)]";

/* ---------------------------------- shell ---------------------------------- */

export function SvcApp({ ctx, template, keyframes, view = null }: { ctx: BizCtx; template: SiteTemplate; keyframes: string; view?: SvcView | null }) {
  const spec = TEMPLATES[template];
  const c = ctx.c;
  const owner = styleOf(c.theme);
  // The template's style, with the owner's own choices on top.
  const style: SiteStyle = { ...spec.style, ...(Object.fromEntries(Object.entries(owner).filter(([, v]) => v !== "auto")) as Partial<SiteStyle>) };
  const texture = style.texture;
  const fonts = fontsHref(style.font);
  const p = spec.palette;
  const accent = ctx.accent;
  const r = readable(accent);
  const designs = Object.fromEntries(c.sections.filter((s) => s.design).map((s) => [s.key, s.design!]));

  const svc: Svc = {
    spec,
    template,
    hero: (c.heroDesign as HeroDesign | null | undefined) ?? spec.hero,
    design: (k) => designs[k] ?? spec.designs[k] ?? "cards",
    view,
  };

  const vars = {
    ["--sv-bg" as string]: p.bg,
    ["--sv-soft" as string]: p.soft,
    ["--sv-card" as string]: p.card,
    ["--sv-ink" as string]: p.ink,
    ["--sv-muted" as string]: p.muted,
    ["--sv-line" as string]: p.line,
    ["--sv-dark" as string]: p.dark,
    ["--sv-dark-soft" as string]: p.darkSoft,
    ["--sv-dark-ink" as string]: p.darkInk,
    ["--sv-accent" as string]: accent,
    ["--sv-accent-soft" as string]: `color-mix(in srgb, ${accent} 10%, white)`,
    ["--sv-on-dark" as string]: onDark(accent),
    // For the shared style rules (textures, outline buttons).
    ["--bz-ink" as string]: p.ink,
    ["--bz-accent" as string]: accent,
    ["--st-soft" as string]: p.soft,
    ...accentVars(accent),
    ["--accent-ink" as string]: r.ink,
    ...styleVars({ ...style, texture: "none" }),
  } as React.CSSProperties;

  return (
    <Biz.Provider value={ctx}>
      <SvcCtx.Provider value={svc}>
        <div style={vars} className={cn("@container relative min-h-full overflow-x-clip bg-[var(--sv-bg)] font-sans text-[var(--sv-ink)] antialiased", styleClass({ ...style, texture: "none" }))} data-texture={texture}>
          {fonts ? <link rel="stylesheet" href={fonts} precedence="default" /> : null}
          <style>{keyframes}</style>
          <Header />
          <main>
            {view ? (
              <SvcPageView view={view} />
            ) : (
              <>
                <Editable k="top" fixed>
                  <Hero />
                </Editable>
                <Badges />
                <Sections />
              </>
            )}
          </main>
          <Footer />
          <MobileBar />
        </div>
      </SvcCtx.Provider>
    </Biz.Provider>
  );
}

/* --------------------------------- helpers --------------------------------- */

export function btn(kind: "solid" | "ghost" | "ghost-dark" | "light" = "solid", size: "md" | "lg" = "md") {
  const { spec } = useSvc();
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--rz-r-btn)] font-semibold transition",
    size === "lg" ? "h-[52px] px-6 text-[15px]" : "h-11 px-5 text-sm",
    spec.caps && "uppercase tracking-[0.06em] text-[13px]",
    kind === "solid" && "bz-solid bg-[var(--sv-accent)] text-[var(--accent-ink)] hover:brightness-110",
    kind === "ghost" && "border border-[var(--sv-line)] bg-[var(--sv-card)] text-[var(--sv-ink)] hover:border-[var(--sv-ink)]/30",
    kind === "ghost-dark" && "border border-white/30 text-white hover:bg-white/10",
    kind === "light" && "bg-white text-[#111] hover:bg-white/90",
  );
}

/** Photos to dress the page with: the gallery, then the business's own, then stock for their trade. */
export function usePhotos(): (i: number) => string | null {
  const { c, shop } = useBiz();
  // Their own photos first; stock photos for their trade fill the rest (or all, until they add some).
  const own = [c.heroPhotoUrl, ...(c.galleryPhotos ?? []).map((p) => p.url), ...(shop?.photos ?? []).map((p) => p.url)];
  const stock = (c.stockPhotos ?? []).map((p) => p.url);
  const pool = [...own, ...stock].filter((u, i, all): u is string => Boolean(u) && all.indexOf(u) === i);
  return (i) => (pool.length ? pool[i % pool.length] : null);
}

/**
 * The photo for a spot: the one the owner placed there, else one from the pool (index), with the
 * point they chose kept in view.
 */
function useSlot(slot: string, fallback: number): { src: string | null; x: number; y: number } {
  const { c } = useBiz();
  const photo = usePhotos();
  const placed = c.images?.[slot];
  if (placed?.url) return { src: placed.url, x: placed.x, y: placed.y };
  // The old "main photo" still leads the top of the page until they place one.
  return { src: photo(fallback), x: 50, y: 50 };
}

/** A placed photo (with its focus point) and its "Change photo" button in the builder. */
export function SlotPhoto({ slot, fallback, className, frame, button }: { slot: string; fallback: number; className?: string; frame?: string; button?: string }) {
  const p = useSlot(slot, fallback);
  return (
    <span className={cn("relative block", frame)}>
      <Photo src={p.src} className={className} x={p.x} y={p.y} />
      <EditPhoto slot={slot} className={button} />
    </span>
  );
}

/** A photo, or a calm tinted block until there is one. */
export function Photo({ src, className, alt = "", x = 50, y = 50 }: { src: string | null; className?: string; alt?: string; x?: number; y?: number }) {
  if (src) return <Img src={src} alt={alt} className={cn("object-cover [object-position:var(--fx)_var(--fy)]", className)} style={{ ["--fx" as string]: `${x}%`, ["--fy" as string]: `${y}%` }} />;
  return <span aria-hidden className={cn("block bg-[linear-gradient(135deg,color-mix(in_srgb,var(--sv-accent)_28%,#cbd5e1),color-mix(in_srgb,var(--sv-accent)_55%,#334155))]", className)} />;
}

/**
 * Words on the template the owner can change by clicking them. A missing key uses the template's
 * words (def); null hides them (in the builder they show faintly so they can be brought back).
 */
export function T({ k, def, as = "span", className, max = 120, multiline }: { k: string; def: string | null | undefined; as?: "span" | "p" | "h2" | "h3"; className?: string; max?: number; multiline?: boolean }) {
  const { c } = useBiz();
  const editing = Boolean(useContext(SectionEdit)?.setText);
  const texts = c.texts ?? {};
  const own = Object.prototype.hasOwnProperty.call(texts, k);
  const value = own ? texts[k] : def;
  if (!value && !editing) return null;
  return <EditText path={`texts:${k}`} value={value ?? ""} as={as} className={className} max={max} multiline={multiline} placeholder={def ?? "Add a short line (optional)"} />;
}

export function Heading({ id, kicker, title, intro, center, dark }: { id: string; kicker: string; title: string; intro?: string | null; center?: boolean; dark?: boolean }) {
  const { spec } = useSvc();
  return (
    <div className={cn("mb-10 max-w-2xl @3xl:mb-14", center && "mx-auto text-center")}>
      <p className={cn("inline-flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.16em]", dark ? "text-[var(--sv-on-dark)]" : "text-[var(--accent-text)]")}>
        {spec.heading === "rule" ? <span aria-hidden className="h-0.5 w-7 bg-current" /> : null}
        <T k={`${id}/kicker`} def={kicker} max={40} />
      </p>
      <T k={`${id}/title`} def={title} as="h2" max={90} className={cn("mt-3 block break-words text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] @3xl:text-[46px]", spec.caps && "uppercase leading-[1]", dark ? "text-[var(--sv-dark-ink)]" : "text-[var(--sv-ink)]")} />
      <T k={`${id}/intro`} def={intro} as="p" max={240} className={cn("mt-4 block text-[17px] leading-relaxed", dark ? "text-[var(--sv-dark-ink)]/70" : "text-[var(--sv-muted)]")} />
    </div>
  );
}

export const card = "rounded-[var(--rz-r-md)] border border-[var(--sv-line)] bg-[var(--sv-card)]";

/**
 * A section's items from the profile: the owner's chosen ones in their order, else the first
 * `auto` (newest first, as the profile gives them).
 */
function usePicks<T>(key: "products" | "portfolio" | "packages" | "reviews" | "services", all: T[], idOf: (t: T) => string | number, auto: number): T[] {
  const { c } = useBiz();
  const ids = c.picks?.[key];
  if (!ids) return all.slice(0, auto);
  const byId = new Map(all.map((t) => [String(idOf(t)), t]));
  return ids.map((id) => byId.get(String(id))).filter((t): t is T => Boolean(t));
}

/**
 * What they offer: their own list with prices, else the trades on their business page (in the
 * owner's chosen order). slug: the trade (for choosing which show); key: the service's page;
 * href: that page, on the live website.
 */
export function useOffers() {
  const { c, shop, pageHref } = useBiz();
  return serviceList(c, tradesOf(shop?.artisan)).map((o) => ({
    i: o.i,
    slug: o.trade,
    key: o.key,
    title: o.title,
    text: o.text,
    price: o.price !== null ? `${o.from ? "From " : ""}${naira(o.price)}` : null,
    href: pageHref ? pageHref(`services/${o.key}`) : null,
  }));
}

export function useTrade(): string | null {
  const { shop } = useBiz();
  return shop?.artisan?.trade?.name ?? shop?.categories?.[0]?.name ?? null;
}

/**
 * The main button ("Book now"): it stays on this website. It goes to the request form on the
 * page; with no form, to the quick action (WhatsApp, call…), then a call. Only a page with none
 * of those falls back to the business page on Rezlify.
 */
export function useBook(): { href: string; label: string; external: boolean } {
  const { book, quick, c, on } = useBiz();
  const { hero } = useSvc();
  // The home page has the form, and so does every other page of the website (at the bottom).
  const formOnPage = hero === "split" || hero === "overlap" || on.includes("request");
  const call = c.contact.phone ?? c.contact.whatsapp;
  if (formOnPage) return { href: "#request", label: book.label, external: false };
  if (quick) return { href: quick.href, label: book.label, external: quick.external };
  if (call) return { href: `tel:${call.replace(/\s/g, "")}`, label: book.label, external: false };
  return { href: book.href, label: book.label, external: true };
}

/** Where the main button, the quick action and the call go. */
function useActions() {
  const { quick, c } = useBiz();
  const book = useBook();
  const call = c.contact.phone ?? c.contact.whatsapp;
  return { book, quick, call };
}

export function QuickLink({ kind = "ghost", size = "lg", className }: { kind?: "ghost" | "ghost-dark" | "brand"; size?: "md" | "lg"; className?: string }) {
  const { quick } = useBiz();
  const cls = btn(kind === "brand" ? "light" : kind, size);
  if (!quick) return null;
  return (
    <a href={quick.href} {...(quick.external ? newTab : {})} className={cn(cls, className)} style={kind === "brand" ? { background: quick.color, color: quick.ink } : undefined}>
      <Icon name={QUICK_ICONS[quick.icon]} className="h-5 w-5" />
      {quick.label}
    </a>
  );
}

/* ---------------------------------- header --------------------------------- */

/** The menu. On the live website, most items open their own page; in the builder they scroll. */
const NAV: { label: string; keys: SiteSection[]; page?: string }[] = [
  { label: "Services", keys: ["offerings", "services", "packages"], page: "services" },
  { label: "Our work", keys: ["gallery", "portfolio"], page: "work" },
  { label: "About", keys: ["about"], page: "about" },
  { label: "Reviews", keys: ["reviews", "testimonials"] },
  { label: "Areas", keys: ["areas"] },
  { label: "Contact", keys: ["contact", "request"], page: "contact" },
];

function useNav() {
  const { on, anchor, c, pageHref } = useBiz();
  return NAV.flatMap((n) => {
    const key = n.keys.find((k) => on.includes(k));
    const id = n.label.toLowerCase().replace(/\s+/g, "-");
    return key ? [{ key: id, page: n.page ?? null, label: c.texts?.[`nav/${id}`] || n.label, href: n.page && pageHref ? pageHref(n.page) : anchor(key) }] : [];
  });
}

function Header() {
  const { c, site, shop, accent, framed, homeHref } = useBiz();
  const book = useBook();
  const { spec, template, view } = useSvc();
  // The page that's open, to mark it in the menu.
  const here = view ? (view.kind === "service" ? "services" : view.kind === "project" ? "work" : view.kind) : null;
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const shopName = shop?.name ?? site.shop.name;
  const dark = template === "svc-bold";
  const phone = c.contact.phone ?? c.contact.whatsapp;

  return (
    <>
      {/* A thin strip on top: an emergency line (Bold), or phone and hours (Booking). */}
      {template === "svc-bold" && phone ? (
        <div className="bg-[var(--sv-accent)] text-[var(--accent-ink)]">
          <div className={cn(WRAP, "flex h-9 items-center justify-between gap-4 text-[12px] font-semibold @3xl:text-[13px]")}>
            <span className="flex items-center gap-2">
              <Icon name="bolt" className="h-4 w-4" />
              <T k="header/strip" def="Call us any time:" max={60} /> {phone}
            </span>
            {c.contact.hours ? <span className="hidden @3xl:inline">{c.contact.hours}</span> : null}
          </div>
        </div>
      ) : null}
      {template === "svc-booking" && (phone || c.contact.hours) ? (
        <div className="hidden bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]/75 @3xl:block">
          <div className={cn(WRAP, "flex h-10 items-center gap-6 text-[13px]")}>
            {phone ? (
              <span className="flex items-center gap-2">
                <Icon name="phone" className="h-4 w-4" />
                {phone}
              </span>
            ) : null}
            {c.contact.email ? (
              <span className="flex items-center gap-2">
                <Icon name="mail" className="h-4 w-4" />
                {c.contact.email}
              </span>
            ) : null}
            {c.contact.hours ? <span className="ml-auto">{c.contact.hours}</span> : null}
          </div>
        </div>
      ) : null}

      <header className={cn("z-30", framed ? "relative" : "sticky top-0", dark ? "bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]" : "border-b border-[var(--sv-line)] bg-[var(--sv-bg)]/90 backdrop-blur-xl")}>
        <div className={cn(WRAP, "flex h-16 items-center gap-4 @3xl:h-[76px]")}>
          <a href={view ? homeHref : "#top"} className="min-w-0">
            <BrandLogo
              brand={brandOf(c.brand, shopName)}
              shopName={shopName}
              shopPhoto={site.shop.logoUrl ?? shop?.profilePhotoUrl ?? null}
              accent={accent}
              size={36}
              letterFallback
              nameClass={cn("text-[17px] font-extrabold tracking-tight", spec.caps && "uppercase", dark ? "text-[var(--sv-dark-ink)]" : "text-[var(--sv-ink)]")}
            />
          </a>
          <nav className="ml-auto hidden items-center gap-7 @5xl:flex">
            {nav.map((n) => (
              <a
                key={n.label}
                href={n.href}
                aria-current={n.page && n.page === here ? "page" : undefined}
                className={cn(
                  "text-[15px] font-medium transition-colors",
                  dark ? "text-[var(--sv-dark-ink)]/70 hover:text-[var(--sv-dark-ink)] aria-[current=page]:text-[var(--sv-dark-ink)]" : "text-[var(--sv-muted)] hover:text-[var(--sv-ink)] aria-[current=page]:text-[var(--sv-ink)]",
                  "aria-[current=page]:font-bold",
                )}
              >
                <T k={`nav/${n.key}`} def={n.label} max={24} />
              </a>
            ))}
          </nav>
          {template === "svc-booking" && phone ? (
            <a href={`tel:${phone}`} className="ml-2 hidden items-center gap-2.5 @5xl:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sv-accent-soft)] text-[var(--accent-text)]">
                <Icon name="phone" className="h-[18px] w-[18px]" />
              </span>
              <span className="text-sm font-bold leading-tight">
                <T k="header/call" def="Call any time" className="block text-[11px] font-medium text-[var(--sv-muted)]" max={40} />
                {phone}
              </span>
            </a>
          ) : (
            <a href={book.href} {...(book.external ? newTab : {})} className={cn(btn("solid"), "ml-auto hidden @2xl:inline-flex @5xl:ml-2")}>
              {book.label}
            </a>
          )}
          <button type="button" onClick={() => setOpen(true)} aria-label="Menu" className={cn("ml-auto flex h-10 w-10 items-center justify-center rounded-full @2xl:ml-0 @5xl:hidden", dark ? "hover:bg-white/10" : "hover:bg-[var(--sv-soft)]")}>
            <Icon name="menu" className="h-6 w-6" />
          </button>
        </div>
      </header>
      {open ? <Menu nav={nav} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function Menu({ nav, onClose }: { nav: { key: string; label: string; href: string }[]; onClose: () => void }) {
  const { framed, homeHref } = useBiz();
  const { view } = useSvc();
  const book = useBook();
  return (
    <div className={cn(framed ? "absolute" : "fixed", "inset-0 z-50")} role="dialog" aria-modal aria-label="Menu">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div className="sp-in absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-[var(--sv-bg)] p-6 text-[var(--sv-ink)]">
        <button type="button" onClick={onClose} aria-label="Close menu" className="ml-auto flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--sv-soft)]">
          <Icon name="close" className="h-6 w-6" />
        </button>
        <nav className="mt-4 flex flex-col">
          {view ? (
            <a href={homeHref} onClick={onClose} className="border-b border-[var(--sv-line)] py-4 text-xl font-semibold">
              Home
            </a>
          ) : null}
          {nav.map((n) => (
            <a key={n.label} href={n.href} onClick={onClose} className="border-b border-[var(--sv-line)] py-4 text-xl font-semibold">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="mt-auto space-y-3 pt-8">
          <a href={book.href} {...(book.external ? newTab : {})} className={cn(btn("solid", "lg"), "w-full")}>
            {book.label}
          </a>
          <QuickLink kind="brand" className="w-full" />
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------- hero ---------------------------------- */

function useHero() {
  const ctx = useBiz();
  const { c, name, place, rating } = ctx;
  const trade = useTrade();
  return {
    headline: c.headline?.trim() || name,
    intro: c.about?.trim().split("\n")[0]?.slice(0, 220) ?? null,
    line: [trade, place ? `in ${place}` : null].filter(Boolean).join(" "),
    rating,
  };
}

function Hero() {
  const { hero } = useSvc();
  if (hero === "split") return <HeroSplit />;
  if (hero === "overlap") return <HeroOverlap />;
  if (hero === "photo") return <HeroPhoto />;
  return <HeroCentered />;
}

/**
 * What Rezlify can vouch for, in one line. These are facts, so the owner can hide them but not
 * reword them. "Payment protected" only shows while bookings go through Rezlify.
 */
function Trust({ dark }: { dark?: boolean }) {
  const { rating, site, c, offersServices } = useBiz();
  const hidden = (k: string) => Object.prototype.hasOwnProperty.call(c.texts ?? {}, `trust/${k}`) && c.texts?.[`trust/${k}`] === null;
  const protectedPay = offersServices;
  const items = [
    rating && !hidden("rating") ? (
      <span key="r" className="flex items-center gap-1.5">
        <Stars value={rating.average} className="h-3.5 w-3.5" />
        <b className={dark ? "text-white" : "text-[var(--sv-ink)]"}>{rating.average.toFixed(1)}</b> from {rating.count} review{rating.count === 1 ? "" : "s"}
      </span>
    ) : null,
    site.shop.isVerified && !hidden("verified") ? <span key="v">Verified on Rezlify</span> : null,
    protectedPay && !hidden("payment") ? <span key="p">Payment protected by Rezlify</span> : null,
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 text-sm", dark ? "text-white/70" : "text-[var(--sv-muted)]")}>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-5">
          {i > 0 ? <span aria-hidden className="h-1 w-1 rounded-full bg-current opacity-50" /> : null}
          {it}
        </span>
      ))}
    </div>
  );
}

function HeroCentered() {
  const { book } = useActions();
  const h = useHero();
  const texture = useTexture();
  return (
    <section id="top" className={cn("relative overflow-hidden", texture)}>
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent,var(--sv-bg)_72%)]" />
      <div className={cn(WRAP, "relative pb-14 pt-14 text-center @3xl:pb-20 @3xl:pt-24")}>
        {h.line ? (
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--sv-line)] bg-[var(--sv-card)] py-1.5 pl-1.5 pr-3.5 text-[13px] font-medium">
            <span className="rounded-full bg-[var(--sv-accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">Verified</span>
            <T k="hero/line" def={h.line} max={80} />
          </p>
        ) : null}
        <EditText path="headline" value={h.headline} as="h1" max={80} className="mx-auto mt-6 max-w-4xl break-words text-[clamp(32px,8.4cqw,76px)] font-extrabold leading-[1.02] tracking-[-0.045em] [text-wrap:balance]" />
        <T k="hero/intro" def={h.intro} as="p" max={240} className="mx-auto mt-6 block max-w-2xl text-[17px] leading-relaxed text-[var(--sv-muted)] @3xl:text-lg" />
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
            {book.label}
            <Icon name="arrow" className="h-4 w-4" />
          </a>
          <QuickLink kind="brand" />
        </div>
        <div className="mt-7 flex justify-center">
          <Trust />
        </div>
        <div className="mt-12 grid grid-cols-2 gap-3 @3xl:mt-16 @3xl:grid-cols-[1fr_1.25fr_1fr] @3xl:gap-5">
          <SlotPhoto slot="hero" fallback={0} frame="col-span-2 @3xl:col-span-1" className="h-[200px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[300px]" />
          <SlotPhoto slot="hero2" fallback={1} className="h-[160px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[300px]" />
          <SlotPhoto slot="hero3" fallback={2} className="h-[160px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[300px]" />
        </div>
      </div>
    </section>
  );
}

function HeroSplit() {
  const { book, call } = useActions();
  const h = useHero();
  const hero = useSlot("hero", 0);
  const shade = useShade();
  const trade = useTrade();
  const { spec } = useSvc();
  return (
    <section id="top" className="relative isolate overflow-hidden bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]">
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-[46%] [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)] @5xl:block">
        <Photo src={hero.src} x={hero.x} y={hero.y} className="h-full w-full" />
        <span aria-hidden className="absolute inset-0 bg-[var(--sv-dark)]" style={{ opacity: shade(40) }} />
        <EditPhoto slot="hero" className="right-4 top-4" />
      </div>
      {trade ? (
        <span aria-hidden className="pointer-events-none absolute -bottom-6 left-0 -z-10 whitespace-nowrap text-[120px] font-black uppercase leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/0.08)] @3xl:text-[240px]">
          {trade}
        </span>
      ) : null}
      <div className={cn(WRAP, "grid gap-10 pb-14 pt-12 @3xl:pb-24 @3xl:pt-20 @5xl:grid-cols-[1.1fr_0.9fr] @5xl:items-end @5xl:gap-14")}>
        <div>
          {h.line ? (
            <p className="inline-flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--sv-on-dark)]">
              <span aria-hidden className="h-0.5 w-7 bg-current" />
              <T k="hero/line" def={h.line} max={80} />
            </p>
          ) : null}
          <EditText path="headline" value={h.headline} as="h1" max={80} className={cn("mt-5 break-words text-[clamp(34px,7.6cqw,84px)] font-black leading-[0.94] tracking-[-0.04em] [text-wrap:balance]", spec.caps && "uppercase")} />
          <T k="hero/intro" def={h.intro} as="p" max={240} className="mt-6 block max-w-xl text-[17px] leading-relaxed text-[var(--sv-dark-ink)]/70" />
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
              {book.label}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
            <QuickLink kind="ghost-dark" />
          </div>
          {call ? (
            <a href={`tel:${call}`} className="mt-10 flex items-center gap-4 border-t border-white/10 pt-7">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sv-accent)] text-[var(--accent-ink)]">
                <Icon name="phone" className="h-5 w-5" />
              </span>
              <span>
                <T k="hero/call" def="Need help now? Call us" className="block text-[13px] text-[var(--sv-dark-ink)]/60" max={60} />
                <span className="text-2xl font-extrabold tracking-tight">{call}</span>
              </span>
            </a>
          ) : null}
        </div>
        <RequestForm className="border-t-4 border-t-[var(--sv-accent)] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)]" title="Request a free quote" />
      </div>
    </section>
  );
}

function HeroOverlap() {
  const { book, call } = useActions();
  const h = useHero();
  const hero = useSlot("hero", 0);
  const shade = useShade();
  const { c, rating } = useBiz();
  const badges = useBadgeList();
  return (
    <section id="top">
      <div className="relative isolate overflow-hidden bg-[var(--sv-dark)] pb-44 pt-14 text-white [clip-path:ellipse(160%_100%_at_50%_0)] @3xl:pb-52 @3xl:pt-24">
        <Photo src={hero.src} x={hero.x} y={hero.y} className="absolute inset-0 -z-20 h-full w-full" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(15_23_42/0.92),color-mix(in_srgb,var(--sv-accent)_70%,transparent)_60%,color-mix(in_srgb,var(--sv-accent)_30%,transparent))]" style={{ opacity: shade(100) / 1 }} />
        <EditPhoto slot="hero" className="right-4 top-4" />
        <div className={WRAP}>
          <T k="hero/line" def={h.line} as="p" max={80} className="block text-[12px] font-bold uppercase tracking-[0.18em] text-white/80" />
          <EditText path="headline" value={h.headline} as="h1" max={80} className="mt-5 max-w-3xl break-words text-[clamp(32px,7.4cqw,72px)] font-extrabold leading-[1.02] tracking-[-0.04em] [text-wrap:balance]" />
          <T k="hero/intro" def={h.intro} as="p" max={240} className="mt-6 block max-w-xl text-[17px] leading-relaxed text-white/80" />
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
              {book.label}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
            {call ? (
              <a href={`tel:${call}`} className="flex items-center gap-2 text-[15px] font-bold text-white">
                <Icon name="phone" className="h-5 w-5" />
                {call}
              </a>
            ) : null}
          </div>
        </div>
      </div>
      <div className={cn(WRAP, "relative z-10 -mt-36 grid gap-10 @3xl:-mt-44 @5xl:grid-cols-[1fr_440px] @5xl:items-start @5xl:gap-14")}>
        <div className="order-2 @5xl:order-1 @5xl:pt-52">
          <p className="inline-flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">
            <span aria-hidden className="h-0.5 w-7 bg-current" />
            <T k="hero/why" def="Why choose us" max={40} />
          </p>
          <ul className="mt-5 space-y-3">
            {badges.slice(0, 4).map((b, i) => (
              <li key={`${i}-${b}`} className="flex items-center gap-3 text-[16px] font-semibold">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--sv-accent-soft)] text-[var(--accent-text)]">
                  <Icon name="check" className="h-4 w-4" stroke={2.2} />
                </span>
                <BadgeText list={badges} i={i} />
              </li>
            ))}
          </ul>
          {rating ? (
            <p className="mt-6 flex items-center gap-2 text-sm text-[var(--sv-muted)]">
              <Stars value={rating.average} />
              <b className="text-[var(--sv-ink)]">{rating.average.toFixed(1)}</b> from {rating.count} reviews on Rezlify
            </p>
          ) : c.contact.hours ? (
            <p className="mt-6 text-sm text-[var(--sv-muted)]">{c.contact.hours}</p>
          ) : null}
        </div>
        <RequestForm className="order-1 shadow-[0_40px_80px_-30px_rgb(15_23_42/0.35)] @5xl:order-2" title="Book a service" />
      </div>
    </section>
  );
}

function HeroPhoto() {
  const { book } = useActions();
  const h = useHero();
  const hero = useSlot("hero", 0);
  const shade = useShade();
  const { spec } = useSvc();
  return (
    <section id="top" className="relative isolate flex min-h-[560px] items-end overflow-hidden text-white @3xl:min-h-[680px]">
      <Photo src={hero.src} x={hero.x} y={hero.y} className="absolute inset-0 -z-20 h-full w-full" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/10" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-black" style={{ opacity: shade(0) }} />
      <EditPhoto slot="hero" className="right-4 top-4" />
      <div className={cn(WRAP, "pb-14 pt-28 @3xl:pb-20")}>
        <T k="hero/line" def={h.line} as="p" max={80} className="block text-[12px] font-bold uppercase tracking-[0.18em] text-white/80" />
        <EditText path="headline" value={h.headline} as="h1" max={80} className={cn("mt-4 max-w-4xl break-words text-[clamp(34px,7.8cqw,80px)] font-extrabold leading-[1] tracking-[-0.04em] [text-wrap:balance]", spec.caps && "uppercase")} />
        <T k="hero/intro" def={h.intro} as="p" max={240} className="mt-6 block max-w-xl text-[17px] leading-relaxed text-white/80" />
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
            {book.label}
          </a>
          <QuickLink kind="ghost-dark" />
        </div>
        <div className="mt-8">
          <Trust dark />
        </div>
      </div>
    </section>
  );
}

/**
 * How dark the top photo is behind the words: the owner's choice (0 to 85%), else the design's
 * own. Returns an opacity for a dark layer; the design's default is given in % (100 = as designed).
 */
function useShade(): (designed: number) => number {
  const { c } = useBiz();
  return (designed) => {
    if (c.heroShade === null || c.heroShade === undefined) return designed === 100 ? 1 : designed / 100;
    // Gradient designs: scale their layer; plain layers: the owner's darkness.
    return designed === 100 ? Math.min(1, 0.35 + c.heroShade / 85) : c.heroShade / 100;
  };
}

/** The texture class for the top of the page (the owner's, else the template's). */
function useTexture(): string {
  const { c } = useBiz();
  const { spec } = useSvc();
  const t = styleOf(c.theme).texture;
  const tex = t === "auto" ? spec.style.texture : t;
  return tex !== "none" && tex !== "auto" ? `rz-tex-${tex}` : "";
}

/* ------------------------------ request form ------------------------------ */

/**
 * Customers say what they need. It's saved on Rezlify and the business gets an email; they can
 * also follow up on WhatsApp with the request written out. In the builder's preview nothing is sent.
 */
/** preset: the service the visitor is looking at (its own page), chosen already. */
export function RequestForm({ className, title, preset = null }: { className?: string; title: string; preset?: string | null }) {
  const { c, site, framed, shop } = useBiz();
  const offers = useOffers();
  const [asked, setAsked] = useState<string | null>(preset);
  const options = [...(asked ? [asked] : []), ...offers.slice(0, 4).map((o) => o.title).filter((t) => t !== asked), "Other"];
  const [pick, setPick] = useState(options[0]);
  // "Ask about this" on a product fills the form with it.
  useEffect(() => {
    const on = (e: Event) => {
      const what = (e as CustomEvent<string>).detail;
      setAsked(what);
      setPick(what);
    };
    window.addEventListener("rz-request", on);
    return () => window.removeEventListener("rz-request", on);
  }, []);
  const [form, setForm] = useState({ name: "", phone: "", area: "", details: "", website: "", date: "" });
  // Order by item: how many of each ("group index|item index" → count), how it reaches them.
  const list = c.priceList?.on && c.priceList.groups.some((g) => g.items.length) ? c.priceList : null;
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [handover, setHandover] = useState<Handover | null>(list?.handover[0] ?? null);
  const picked = list
    ? list.groups.flatMap((g, gi) => g.items.map((it, ii) => ({ group: g.name, ...it, qty: counts[`${gi}|${ii}`] ?? 0 })).filter((it) => it.qty > 0))
    : [];
  const pieces = picked.reduce((n, it) => n + it.qty, 0);
  const priced = picked.filter((it) => it.price !== null);
  const estimate = priced.length ? priced.reduce((n, it) => n + it.price! * it.qty, 0) : null;
  const unpriced = picked.some((it) => it.price === null);
  const HANDOVER_TEXT: Record<Handover, string> = { pickup: "Pick up from me", dropoff: "I'll drop it off", home: "Come to me" };
  // The trade's own questions (the car, the type of place…): the chosen service's trade, else their main one.
  const forms = c.requestForms ?? {};
  const pickedTrade = offers.find((o) => o.title === pick)?.slug ?? null;
  const trade = list ? null : pickedTrade && forms[pickedTrade] ? pickedTrade : shop?.artisan?.trade?.slug && forms[shop.artisan.trade.slug] ? shop.artisan.trade.slug : null;
  const tradeForm = trade ? forms[trade] : null;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const questions = (tradeForm?.fields ?? []).filter((f) => isAsked(f, answers));
  const [photos, setPhotos] = useState<File[]>([]);
  const maxPhotos = Math.min(tradeForm?.photos.max ?? 3, 3);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const wa = c.contact.whatsapp;
  const call = c.contact.phone ?? wa;
  const intl = (n: string) => {
    const d = n.replace(/\D/g, "");
    return d.startsWith("0") ? `234${d.slice(1)}` : d;
  };
  const text = [
    picked.length ? "Hello, I'd like to order:" : `Hello, I'd like to request: ${pick}`,
    ...picked.map((it) => `• ${it.qty} × ${it.name}${it.group ? ` (${it.group})` : ""}`),
    estimate !== null ? `Estimate: ${naira(estimate)}${unpriced ? " plus items priced on request" : ""}` : null,
    picked.length && handover ? HANDOVER_TEXT[handover] : null,
    ...questions.filter((f) => answers[f.key]).map((f) => `${f.label.replace(/\?$/, "")}: ${answers[f.key]}`),
    form.date && `When: ${new Date(`${form.date}T12:00:00`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })}`,
    form.name && `Name: ${form.name}`,
    form.area && `Area: ${form.area}`,
    form.details && `Details: ${form.details}`,
  ]
    .filter(Boolean)
    .join("\n");
  const waHref = wa ? `https://wa.me/${intl(wa)}?text=${encodeURIComponent(text)}` : null;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (framed || !site.name) {
      setError("This is a preview. On your live website, requests arrive in your dashboard and by email.");
      return;
    }
    setState("sending");
    setError("");
    try {
      await sendSiteRequest(site.name, {
        service: list ? null : pick === "Other" ? null : pick,
        name: form.name,
        phone: form.phone,
        area: form.area || null,
        details: form.details || null,
        website: form.website,
        ...(list ? { items: picked.map((it) => ({ group: it.group, name: it.name, qty: it.qty })), handover: picked.length ? handover : null, date: form.date || null } : {}),
        ...(trade ? { trade, answers: Object.fromEntries(questions.filter((f) => answers[f.key]).map((f) => [f.key, answers[f.key]])), date: form.date || null } : {}),
      }, await Promise.all(photos.map((f) => shrinkImage(f, 1600).catch(() => f))));
      setState("sent");
    } catch (err) {
      setState("idle");
      setError(err instanceof SiteError ? err.message : "We couldn't send your request. Please try again.");
    }
  }

  if (state === "sent") {
    return (
      <div id="request" className={cn("scroll-mt-24 rounded-[var(--rz-r-lg)] border border-[var(--sv-line)] bg-[var(--sv-card)] p-6 text-center text-[var(--sv-ink)] @3xl:p-10", className)}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--sv-accent-soft)] text-[var(--accent-text)]">
          <Icon name="check" className="h-7 w-7" stroke={2.2} />
        </span>
        <h3 className="mt-5 text-[24px] font-extrabold tracking-[-0.02em]">Request sent</h3>
        <p className="mx-auto mt-2 max-w-sm text-[var(--sv-muted)]">Thanks, {form.name.split(" ")[0]}. We&apos;ll call or message you on {form.phone} soon.</p>
        {waHref ? (
          <a href={waHref} {...newTab} className={cn(btn("ghost"), "mt-6")}>
            <Icon name="whatsapp" className="h-[18px] w-[18px]" />
            Also send it on WhatsApp
          </a>
        ) : null}
      </div>
    );
  }

  const field = "h-12 w-full rounded-[var(--rz-r-sm)] border border-[var(--sv-line)] bg-[var(--sv-soft)] px-3.5 text-[15px] text-[var(--sv-ink)] outline-none placeholder:text-[var(--sv-muted)]/70 focus:border-[var(--sv-accent)]";
  const label = "mb-1.5 block text-[13px] font-bold text-[var(--sv-ink)]";
  return (
    <form id="request" onSubmit={send} className={cn("relative scroll-mt-24 rounded-[var(--rz-r-lg)] border border-[var(--sv-line)] bg-[var(--sv-card)] p-6 text-[var(--sv-ink)] @3xl:p-8", className)}>
      <T k="form/title" def={title} as="h3" max={60} className="block text-[24px] font-extrabold tracking-[-0.02em]" />
      <T k="form/text" def="Free quote. We reply as soon as we can." as="p" max={120} className="mt-1 block text-sm text-[var(--sv-muted)]" />
      {list ? (
        <ItemPicker list={list} counts={counts} setCounts={setCounts} pieces={pieces} estimate={estimate} unpriced={unpriced} />
      ) : (
        <>
          <T k="form/ask" def="What do you need?" as="p" max={60} className={cn(label, "mt-5")} />
          <div className="flex flex-wrap gap-2">
            {options.map((o) => (
              <button key={o} type="button" onClick={() => setPick(o)} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold transition", pick === o ? "border-[var(--sv-accent)] bg-[var(--sv-accent)] text-[var(--accent-ink)]" : "border-[var(--sv-line)] hover:border-[var(--sv-ink)]/30")}>
                {o}
              </button>
            ))}
          </div>
        </>
      )}
      {tradeForm && questions.length ? (
        <div className="mt-4 grid gap-3 @2xl:grid-cols-2">
          {questions.map((f) => {
            const pills = f.type === "select" && (f.options?.length ?? 0) <= 4;
            // Choices as buttons sit in a group, not a label (a label would press the first one).
            const Wrap = pills ? "div" : "label";
            return (
            <Wrap key={f.key} {...(pills ? { role: "group", "aria-label": f.label } : {})} className={cn("block", (f.type === "textarea" || pills) && "@2xl:col-span-2")}>
              <span className={label}>
                {f.label}
                {f.required ? "" : " (optional)"}
              </span>
              {pills ? (
                <span className="flex flex-wrap gap-2">
                  {f.options!.map((o) => (
                    <button key={o} type="button" onClick={() => setAnswers({ ...answers, [f.key]: o })} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold transition", answers[f.key] === o ? "border-[var(--sv-accent)] bg-[var(--sv-accent)] text-[var(--accent-ink)]" : "border-[var(--sv-line)] hover:border-[var(--sv-ink)]/30")}>
                      {o}
                    </button>
                  ))}
                </span>
              ) : f.type === "select" ? (
                <select required={f.required} value={answers[f.key] ?? ""} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })} className={field}>
                  <option value="">Choose…</option>
                  {f.options!.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea required={f.required} rows={2} maxLength={1000} value={answers[f.key] ?? ""} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })} placeholder={f.placeholder} className={cn(field, "h-auto py-3")} />
              ) : (
                <input
                  required={f.required}
                  type={f.type === "number" ? "number" : "text"}
                  min={f.min}
                  max={f.max}
                  maxLength={120}
                  value={answers[f.key] ?? ""}
                  onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  className={field}
                />
              )}
              {f.hint ? <span className="mt-1 block text-[12px] text-[var(--sv-muted)]">{f.hint}</span> : null}
            </Wrap>
            );
          })}
        </div>
      ) : null}
      {list && (list.handover.length > 1 || list.dates) ? (
        <div className="mt-4 grid gap-3 @2xl:grid-cols-2">
          {list.handover.length > 1 ? (
            <div>
              <T k="form/handover" def="How should we get it?" as="p" max={50} className={label} />
              <div className="flex flex-wrap gap-2">
                {list.handover.map((h) => (
                  <button key={h} type="button" onClick={() => setHandover(h)} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold transition", handover === h ? "border-[var(--sv-accent)] bg-[var(--sv-accent)] text-[var(--accent-ink)]" : "border-[var(--sv-line)] hover:border-[var(--sv-ink)]/30")}>
                    {HANDOVER_TEXT[h]}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {list.dates ? (
            <label>
              <T k="form/date" def="When?" as="span" max={40} className={label} />
              <input type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} />
            </label>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4 grid gap-3 @2xl:grid-cols-2">
        <label>
          <span className={label}>Name</span>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className={field} />
        </label>
        <label>
          <span className={label}>Phone</span>
          <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="080…" className={field} />
        </label>
      </div>
      <label className="mt-3 block">
        <span className={label}>Area</span>
        <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder={list && handover === "dropoff" ? "Where are you? (optional)" : "Where should we come?"} className={field} />
      </label>
      <label className="mt-3 block">
        <span className={label}>{tradeForm ? `${tradeForm.note.label} (optional)` : "Details (optional)"}</span>
        <textarea value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} rows={3} placeholder={tradeForm?.note.placeholder ?? "Tell us a little about the job"} className={cn(field, "h-auto py-3")} />
      </label>
      {tradeForm ? (
        <label className="mt-3 block">
          <span className={label}>{tradeForm.when.label} (optional)</span>
          <input type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} />
        </label>
      ) : null}
      {!list ? <PhotoAdder label={tradeForm?.photos.label ?? "Photos (optional)"} files={photos} max={maxPhotos} onChange={setPhotos} /> : null}
      {/* People never see this; bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="absolute h-0 w-0 opacity-0" />
      {error ? <p className="mt-4 rounded-[var(--rz-r-sm)] bg-[var(--sv-accent-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--sv-ink)]">{error}</p> : null}
      <button type="submit" disabled={state === "sending"} className={cn(btn("solid", "lg"), "mt-5 w-full disabled:opacity-60")}>
        {state === "sending" ? "Sending…" : picked.length ? <T k="form/button-order" def="Send my order" max={30} /> : <T k="form/button" def="Send request" max={30} />}
      </button>
      <p className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 text-[12px] text-[var(--sv-muted)]">
        {call ? (
          <>
            Prefer to talk?{" "}
            <a href={`tel:${call}`} className="font-semibold text-[var(--accent-text)]">
              Call {call}
            </a>
          </>
        ) : (
          "We usually reply the same day."
        )}
      </p>
    </form>
  );
}

/** Up to a few photos of the job, with previews; each can be removed. */
function PhotoAdder({ label, files, max, onChange }: { label: string; files: File[]; max: number; onChange: (f: File[]) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  return (
    <div className="mt-3">
      <span className="mb-1.5 block text-[13px] font-bold text-[var(--sv-ink)]">{label}</span>
      <div className="flex flex-wrap gap-2">
        {urls.map((u, i) => (
          <span key={u} className="relative block h-20 w-20 overflow-hidden rounded-[var(--rz-r-sm)] border border-[var(--sv-line)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} aria-label="Remove photo" className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white">
              ✕
            </button>
          </span>
        ))}
        {files.length < max ? (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--rz-r-sm)] border border-dashed border-[var(--sv-line)] text-[11px] font-semibold text-[var(--sv-muted)] hover:border-[var(--sv-accent)]">
            <Icon name="plus" className="h-5 w-5" />
            Add photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
                onChange([...files, ...picked].slice(0, max));
                e.target.value = "";
              }}
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Order by item: the price list with + and − on each item, in groups (tabs when there are
 * several), and a running estimate.
 */
function ItemPicker({
  list,
  counts,
  setCounts,
  pieces,
  estimate,
  unpriced,
}: {
  list: PriceList;
  counts: Record<string, number>;
  setCounts: (f: (c: Record<string, number>) => Record<string, number>) => void;
  pieces: number;
  estimate: number | null;
  unpriced: boolean;
}) {
  const groups = list.groups.map((g, gi) => ({ ...g, gi })).filter((g) => g.items.length);
  const [tab, setTab] = useState(groups[0]?.gi ?? 0);
  const group = groups.find((g) => g.gi === tab) ?? groups[0];
  const bump = (key: string, d: number) => setCounts((c) => ({ ...c, [key]: Math.max(0, Math.min(99, (c[key] ?? 0) + d)) }));
  const inGroup = (gi: number) => list.groups[gi].items.reduce((n, _, ii) => n + (counts[`${gi}|${ii}`] ?? 0), 0);
  if (!group) return null;
  return (
    <div className="mt-5">
      <T k="form/items" def="What would you like?" as="p" max={60} className="mb-2 block text-[13px] font-bold text-[var(--sv-ink)]" />
      {groups.length > 1 ? (
        <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {groups.map((g) => {
            const n = inGroup(g.gi);
            return (
              <button key={g.gi} type="button" onClick={() => setTab(g.gi)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition", tab === g.gi ? "border-[var(--sv-ink)] bg-[var(--sv-ink)] text-[var(--sv-bg)]" : "border-[var(--sv-line)] hover:border-[var(--sv-ink)]/30")}>
                {g.name ?? "Items"}
                {n ? <span className={cn("rounded-full px-1.5 text-[11px]", tab === g.gi ? "bg-white/20" : "bg-[var(--sv-accent-soft)] text-[var(--accent-text)]")}>{n}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
      <ul className="max-h-[340px] divide-y divide-[var(--sv-line)] overflow-y-auto rounded-[var(--rz-r-sm)] border border-[var(--sv-line)]">
        {group.items.map((it, ii) => {
          const key = `${group.gi}|${ii}`;
          const n = counts[key] ?? 0;
          return (
            <li key={key} className={cn("flex items-center gap-3 px-3.5 py-2.5", n > 0 && "bg-[var(--sv-accent-soft)]")}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{it.name}</span>
                <span className="block text-[12px] text-[var(--sv-muted)]">{it.price !== null ? `${naira(it.price)}${it.unit ? ` ${it.unit}` : ""}` : "Price on request"}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => bump(key, -1)} disabled={!n} aria-label={`One less ${it.name}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sv-line)] bg-[var(--sv-card)] text-lg leading-none disabled:opacity-30">
                  −
                </button>
                <span className="w-7 text-center text-[15px] font-bold tabular-nums" aria-live="polite">
                  {n}
                </span>
                <button type="button" onClick={() => bump(key, 1)} aria-label={`One more ${it.name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sv-accent)] text-lg leading-none text-[var(--accent-ink)]">
                  +
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-2.5 flex items-baseline justify-between gap-3 rounded-[var(--rz-r-sm)] bg-[var(--sv-soft)] px-3.5 py-3">
        <span className="text-[13px] font-semibold text-[var(--sv-muted)]">{pieces ? `${pieces} item${pieces === 1 ? "" : "s"}` : "Nothing added yet"}</span>
        <span className="text-right">
          <span className="block text-[18px] font-extrabold tabular-nums">{estimate !== null ? naira(estimate) : "—"}</span>
          <span className="block text-[11px] text-[var(--sv-muted)]">{unpriced ? "Estimate, plus items priced on request" : "Estimate. We confirm the final price."}</span>
        </span>
      </div>
    </div>
  );
}

/* --------------------------------- badges --------------------------------- */

/** Their own trust lines, else what Rezlify knows about them. */
export function useBadgeList(): string[] {
  const { c, site, shop, rating, offersServices } = useBiz();
  // Their own badges; Rezlify's payment promise only while bookings actually go through Rezlify.
  if (c.badges?.length) return c.badges.filter((b) => offersServices || !/payment protected by rezlify/i.test(b));
  const years = shop?.artisan?.yearsExperience;
  return [
    site.shop.isVerified ? "Verified on Rezlify" : null,
    shop?.isCacVerified ? "Registered business (CAC)" : null,
    years ? `${years}+ years of experience` : null,
    rating ? `${rating.average.toFixed(1)}★ from ${rating.count} reviews` : null,
    // Only true while bookings go through Rezlify.
    offersServices ? "Payment protected by Rezlify" : null,
  ].filter(Boolean) as string[];
}

function Badges() {
  const { spec, hero } = useSvc();
  const list = useBadgeList();
  // The overlapping form already lists them.
  if (!list.length || hero === "overlap") return null;
  if (spec.badges === "band") {
    return (
      <div className="bg-[var(--sv-accent-soft)]">
        <div className={cn(WRAP, "flex flex-wrap items-center justify-center gap-x-10 gap-y-3 py-7 text-[15px] font-extrabold text-[var(--accent-text)] @3xl:justify-between", spec.caps && "uppercase tracking-[0.04em] text-[13px]")}>
          {list.map((b, i) => (
            <span key={`${i}-${b}`} className="flex items-center gap-2">
              <Icon name="shield" className="h-[18px] w-[18px]" />
              <BadgeText list={list} i={i} />
            </span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={WRAP}>
      <div className="flex flex-wrap gap-x-8 gap-y-3 border-y border-[var(--sv-line)] py-6 text-[15px] font-semibold text-[var(--sv-muted)] @3xl:justify-between">
        {list.map((b, i) => (
          <span key={`${i}-${b}`} className="flex items-center gap-2">
            <Icon name="check" className="h-4 w-4 text-[var(--accent-text)]" stroke={2.2} />
            <BadgeText list={list} i={i} />
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- sections -------------------------------- */

function Sections() {
  const { on, c } = useBiz();
  const { hero } = useSvc();
  // Trades show only when there's no price list (the price list covers them).
  const list = on.filter((k) => k !== "lawyer" && !(k === "services" && c.offerings.length) && !(k === "request" && (hero === "split" || hero === "overlap")));
  let soft = false;
  return (
    <>
      {list.map((k) => {
        const band = k === "highlights" || k === "cta";
        const bg = !band && (soft = !soft) === false;
        return (
          <Editable key={k} k={k}>
            <section id={k} className={cn(!band && SECTION, band && "scroll-mt-20", bg && "bg-[var(--sv-soft)]")}>
              <Section k={k} />
            </section>
          </Editable>
        );
      })}
    </>
  );
}

function Section({ k }: { k: SiteSection }) {
  switch (k) {
    case "offerings":
    case "services":
      return <Offers />;
    case "packages":
      return <Packages />;
    case "steps":
      return <Steps />;
    case "about":
      return <About />;
    case "highlights":
      return <Stats />;
    case "gallery":
      return <Gallery />;
    case "portfolio":
      return <Projects />;
    case "testimonials":
    case "reviews":
      return <Voices k={k} />;
    case "areas":
      return <Areas />;
    case "faq":
      return <Faq />;
    case "cta":
      return <Cta />;
    case "request":
      return <RequestSection />;
    case "contact":
      return <Contact />;
    case "products":
      return <Products />;
    default:
      return null;
  }
}

/* ------------------------------- what we offer ------------------------------ */

/** all: the Services page (every service, no "See all" link). */
export function Offers({ all = false }: { all?: boolean }) {
  const { design, view } = useSvc();
  const d = design("offerings");
  const offers = useOffers();
  const book = useBook();
  const head = <Heading id="offerings" kicker="What we do" title="Services we provide" center={d === "rows" || d === "tiers"} />;
  // Each service opens its own page on the live website; in the builder, the booking.
  const go = (o: { href: string | null }) => (o.href ? { href: o.href } : { href: book.href, ...(book.external ? newTab : {}) });
  const more = !all && !view ? <MoreLink page="services" k="offerings/all" def="See all services" /> : null;

  if (d === "tiles") {
    return (
      <div className={WRAP}>
        {head}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--rz-r-md)] bg-[var(--sv-line)] @5xl:grid-cols-4">
          {offers.slice(0, all ? 24 : 8).map((o, i) => (
            <a key={o.key} {...go(o)} className="group relative flex h-[280px] flex-col justify-end overflow-hidden p-5 text-white @3xl:h-[400px] @3xl:p-7">
              <OfferPhoto i={i} className="absolute inset-0 -z-0 h-full w-full transition duration-500 group-hover:scale-105" />
              <EditPhoto slot={`offer${i}`} className="right-3 top-3" />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-[var(--sv-dark)]/10 to-[var(--sv-dark)]/90" />
              <span className="absolute left-5 top-5 text-sm font-extrabold text-[var(--sv-on-dark)] @3xl:left-7 @3xl:top-7">{String(i + 1).padStart(2, "0")}</span>
              <span className="relative">
                <OfferText o={o} field="title" className="block text-[18px] font-extrabold uppercase leading-tight tracking-tight @3xl:text-[22px]" />
                {o.text ? <OfferText o={o} field="description" className="mt-2 line-clamp-2 hidden text-sm leading-relaxed text-white/75 @3xl:block" /> : null}
                <span className="mt-3 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.08em]">
                  {o.price ?? (o.href ? <T k="offerings/more" def="Learn more" max={24} /> : <T k="offerings/book" def="Book now" max={24} />)}
                  <Icon name="arrow" className="h-4 w-4" />
                </span>
              </span>
            </a>
          ))}
        </div>
        {more}
      </div>
    );
  }

  if (d === "rows") {
    return (
      <div className={WRAP}>
        {head}
        <div className="space-y-14 @3xl:space-y-20">
          {offers.slice(0, all ? 24 : 6).map((o, i) => (
            <div key={o.key} className="grid items-center gap-7 @3xl:grid-cols-2 @3xl:gap-16">
              <span className={cn("relative block", i % 2 === 1 && "@3xl:order-2")}>
                <OfferPhoto i={i} className="h-[240px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[380px]" />
                <EditPhoto slot={`offer${i}`} />
              </span>
              <div>
                <p className="flex items-center gap-3 text-sm font-extrabold text-[var(--accent-text)]">
                  {String(i + 1).padStart(2, "0")}
                  <span aria-hidden className="h-px w-12 bg-current" />
                </p>
                <OfferText o={o} field="title" as="h3" className="mt-3 block text-[28px] font-extrabold leading-tight tracking-[-0.03em] @3xl:text-[34px]" />
                <OfferText o={o} field="description" className="mt-3 block text-[17px] leading-relaxed text-[var(--sv-muted)]" />
                <div className="mt-6 flex flex-wrap items-center gap-5">
                  {o.price ? <span className="text-[22px] font-extrabold">{o.price}</span> : null}
                  <a {...go(o)} className="flex items-center gap-1.5 font-bold text-[var(--accent-text)]">
                    {o.href ? <T k="offerings/more" def="Learn more" max={24} /> : <T k="offerings/book-this" def="Book this" max={24} />}
                    <Icon name="arrow" className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
        {more}
      </div>
    );
  }

  if (d === "tiers") return <Tiers items={offers.slice(0, all ? 24 : 3).map((o) => ({ title: o.title, price: o.price, text: o.text, includes: [], href: o.href }))} head={head} more={more} />;

  return (
    <div className={WRAP}>
      {head}
      <div className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3 @5xl:gap-5">
        {offers.map((o) => (
          <a key={o.key} {...go(o)} className={cn(card, "group relative flex flex-col p-7 transition hover:border-[var(--sv-accent)] hover:shadow-[0_18px_40px_-24px_color-mix(in_srgb,var(--sv-accent)_60%,transparent)]")}>
            {o.slug ? <ItemTools section="services" id={o.slug} shown={offers.map((x) => x.slug).filter((x): x is string => Boolean(x))} /> : null}
            <span className="flex h-12 w-12 items-center justify-center rounded-[var(--rz-r-sm)] bg-[var(--sv-accent-soft)] text-lg font-extrabold text-[var(--accent-text)]">{o.title.slice(0, 1).toUpperCase()}</span>
            <OfferText o={o} field="title" className="mt-6 text-[20px] font-bold tracking-[-0.02em]" />
            <OfferText o={o} field="description" className="mt-2 text-[15px] leading-relaxed text-[var(--sv-muted)]" />
            <span className="mt-auto flex items-center justify-between pt-6 text-sm text-[var(--sv-muted)]">
              {o.price ? <b className="text-[16px] text-[var(--sv-ink)]">{o.price}</b> : <T k="offerings/quote" def="Ask for a quote" max={30} />}
              <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]" />
            </span>
          </a>
        ))}
      </div>
      {more}
    </div>
  );
}

/** "See all services →" under a home-page section, on the live website. */
export function MoreLink({ page, k, def }: { page: string; k: string; def: string }) {
  const { pageHref } = useBiz();
  if (!pageHref) return null;
  return (
    <div className="mt-10 text-center">
      <a href={pageHref(page)} className="inline-flex items-center gap-2 font-bold text-[var(--accent-text)] hover:underline hover:underline-offset-4">
        <T k={k} def={def} max={40} />
        <Icon name="arrow" className="h-4 w-4" />
      </a>
    </div>
  );
}

function Tiers({ items, head, more }: { items: { title: string; price: string | null; text: string | null; includes: string[]; tools?: React.ReactNode; href?: string | null }[]; head: React.ReactNode; more?: React.ReactNode }) {
  const book = useBook();
  return (
    <div className={WRAP}>
      {head}
      <div className="grid gap-5 @5xl:grid-cols-3">
        {items.map((t, i) => {
          const hot = items.length === 3 ? i === 1 : i === 0;
          return (
            <div key={t.title} className={cn("group relative flex flex-col rounded-[var(--rz-r-md)] border p-8", hot ? "border-[var(--sv-dark)] bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]" : "border-[var(--sv-line)] bg-[var(--sv-card)]")}>
              {t.tools}
              {hot ? <span className="absolute right-6 top-0 -translate-y-1/2 rounded-[var(--rz-r-sm)] bg-[var(--sv-accent)] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent-ink)]"><T k="tiers/badge" def="Most booked" max={24} /></span> : null}
              <p className={cn("text-[13px] font-bold uppercase tracking-[0.1em]", hot ? "text-[var(--sv-on-dark)]" : "text-[var(--accent-text)]")}>{t.title}</p>
              <p className="mt-4 text-[40px] font-black leading-none tracking-[-0.03em]">{t.price ?? "Custom"}</p>
              {t.text ? <p className={cn("mt-3 text-[15px] leading-relaxed", hot ? "text-[var(--sv-dark-ink)]/70" : "text-[var(--sv-muted)]")}>{t.text}</p> : null}
              {t.includes.length ? (
                <ul className="mt-6 space-y-2.5 text-[15px]">
                  {t.includes.slice(0, 6).map((x) => (
                    <li key={x} className="flex gap-2.5">
                      <Icon name="check" className={cn("mt-0.5 h-4 w-4 shrink-0", hot ? "text-[var(--sv-on-dark)]" : "text-[var(--accent-text)]")} stroke={2.2} />
                      {x}
                    </li>
                  ))}
                </ul>
              ) : null}
              <a {...(t.href ? { href: t.href } : { href: book.href, ...(book.external ? newTab : {}) })} className={cn(btn(hot ? "solid" : "ghost", "lg"), "mt-8 w-full")}>
                {t.href ? <T k="tiers/more" def="Learn more" max={24} /> : <T k="tiers/button" def="Book this" max={24} />}
              </a>
            </div>
          );
        })}
      </div>
      {more}
    </div>
  );
}

export function Packages() {
  const { shop } = useBiz();
  const picked = usePicks("packages", shop?.packages ?? [], (p) => p.id, 3);
  const shown = picked.map((p) => p.id);
  const items = picked.map((p) => ({ title: p.title, price: naira(p.price), text: p.description, includes: p.includes, tools: <ItemTools section="packages" id={p.id} shown={shown} className="right-3 top-3" /> }));
  return <Tiers items={items} head={<Heading id="packages" kicker="Packages" title="Simple, upfront prices" center />} />;
}

/* ------------------------------- how it works ------------------------------- */

export function Steps() {
  const { c } = useBiz();
  const { design } = useSvc();
  const steps = c.steps ?? [];
  if (design("steps") === "line") {
    return (
      <div className={WRAP}>
        <Heading id="steps" kicker="How it works" title={`Done in ${steps.length} simple steps`} />
        <ol className="relative grid gap-8 @3xl:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: steps.length }}>
          <span aria-hidden className="absolute left-0 right-0 top-6 hidden h-px bg-[var(--sv-line)] @3xl:block" />
          {steps.map((s, i) => (
            <li key={i} className="relative">
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sv-accent)] text-[15px] font-extrabold text-[var(--accent-ink)] ring-8 ring-[var(--sv-bg)]">{i + 1}</span>
              <EditText path={`steps.${i}.title`} value={s.title} as="h3" max={40} className="mt-6 block text-[20px] font-extrabold tracking-[-0.02em]" />
              <EditText path={`steps.${i}.text`} value={s.text} as="p" max={160} className="mt-2 block leading-relaxed text-[var(--sv-muted)]" placeholder="Add a short line" />
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <div className={WRAP}>
      <Heading id="steps" kicker="How it works" title={`Booked in ${steps.length} simple steps`} />
      <ol className="grid gap-4 @3xl:grid-cols-[repeat(var(--n),minmax(0,1fr))] @3xl:gap-5" style={{ ["--n" as string]: steps.length }}>
        {steps.map((s, i) => (
          <li key={i} className="rounded-[var(--rz-r-md)] bg-[var(--sv-accent-soft)] p-7">
            <span className="text-[15px] font-extrabold text-[var(--accent-text)]">{String(i + 1).padStart(2, "0")}</span>
            <EditText path={`steps.${i}.title`} value={s.title} as="h3" max={40} className="mt-10 block text-[22px] font-extrabold tracking-[-0.02em]" />
            <EditText path={`steps.${i}.text`} value={s.text} as="p" max={160} className="mt-2 block leading-relaxed text-[var(--sv-muted)]" placeholder="Add a short line" />
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------------------------- about ---------------------------------- */

export function About() {
  const { c, shop } = useBiz();
  const { design } = useSvc();
  const founder = design("about") === "founder";
  const ownerName = shop?.owner.name ?? null;
  return (
    <div className={cn(WRAP, "grid items-center gap-10 @5xl:grid-cols-2 @5xl:gap-20")}>
      <div className="relative">
        <SlotPhoto slot="about" fallback={3} className="h-[340px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[520px]" />
        {!founder && shop?.profilePhotoUrl ? <Img src={shop.profilePhotoUrl} alt="" className="absolute -bottom-6 right-6 h-24 w-24 rounded-full border-4 border-[var(--sv-bg)] object-cover shadow-lg" /> : null}
      </div>
      <div>
        <Heading id="about" kicker="About us" title={founder ? "A business that treats your home like ours" : "Who we are"} />
        <EditText path="about" value={c.about} as="p" multiline max={1500} className="-mt-4 block whitespace-pre-line break-words text-[17px] leading-relaxed text-[var(--sv-muted)]" placeholder="Tell customers about your business" />
        {founder ? (
          <div className="mt-7">
            {/* The signature: their account name until they write the one they want (e.g. "Funmi Adeyemi"). */}
            <T k="about/name" def={ownerName} as="p" max={40} className="block font-[cursive] text-[32px] leading-none text-[var(--accent-text)]" />
            <T k="about/role" def="Founder" as="p" max={40} className="mt-2 block text-sm text-[var(--sv-muted)]" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------------------------- stats ---------------------------------- */

export function Stats() {
  const { c } = useBiz();
  const { design } = useSvc();
  if (design("highlights") === "band") {
    return (
      <div className="bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]">
        <dl className={cn(WRAP, "grid grid-cols-2 @3xl:grid-cols-4")}>
          {c.highlights.map((h, i) => (
            <div key={i} className={cn("border-white/10 px-2 py-10 @3xl:px-6 @3xl:py-14", i > 0 && "@3xl:border-l")}>
              <EditText path={`highlights.${i}.value`} value={h.value} as="dt" max={12} className="block text-[44px] font-black leading-none tracking-[-0.04em] @3xl:text-[64px]" />
              <EditText path={`highlights.${i}.label`} value={h.label} as="dd" max={40} className="mt-3 block text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--sv-dark-ink)]/60" />
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div className={cn(WRAP, "py-12 @3xl:py-16")}>
      <dl className="grid grid-cols-2 gap-8 border-y border-[var(--sv-line)] py-10 @3xl:grid-cols-4">
        {c.highlights.map((h, i) => (
          <div key={i} className="text-center">
            <EditText path={`highlights.${i}.value`} value={h.value} as="dt" max={12} className="block text-[40px] font-extrabold leading-none tracking-[-0.04em] text-[var(--accent-text)] @3xl:text-[52px]" />
            <EditText path={`highlights.${i}.label`} value={h.label} as="dd" max={40} className="mt-2 block text-sm text-[var(--sv-muted)]" />
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ------------------------------ gallery, work ------------------------------ */

/** all: the Work page (every photo, in a plain grid). */
export function Gallery({ all = false }: { all?: boolean }) {
  const { c } = useBiz();
  const { design, view } = useSvc();
  const photos = (c.galleryPhotos ?? []).filter((p) => p.url);
  const mosaic = !all && design("gallery") === "mosaic";
  return (
    <div className={WRAP}>
      <Heading id="gallery" kicker="Our work" title="Jobs we're proud of" />
      <div className={cn("grid gap-3 @3xl:gap-4", mosaic ? "grid-cols-2 @3xl:grid-cols-3 @3xl:grid-rows-[260px_260px]" : "grid-cols-2 @3xl:grid-cols-3")}>
        {photos.slice(0, all ? 60 : mosaic ? 5 : 9).map((p, i) => (
          <Photo key={p.id} src={p.url} className={cn("w-full rounded-[var(--rz-r-md)]", mosaic ? (i === 0 ? "col-span-2 h-[260px] @3xl:col-span-1 @3xl:row-span-2 @3xl:h-full" : "h-[160px] @3xl:h-full") : "aspect-square")} />
        ))}
      </div>
      {!all && !view && photos.length > (mosaic ? 5 : 9) ? <MoreLink page="work" k="gallery/all" def="See all our work" /> : null}
    </div>
  );
}

/** all: the Work page (every project). except: the project already open. */
export function Projects({ all = false, except, title }: { all?: boolean; except?: number; title?: string }) {
  const { shop, workHref } = useBiz();
  const { view } = useSvc();
  const picked = usePicks("portfolio", shop?.portfolio ?? [], (p) => p.id, 9);
  const list = (all ? (shop?.portfolio ?? []) : picked).filter((p) => p.id !== except);
  const shown = list.map((p) => p.id);
  return (
    <div className={WRAP}>
      <Heading id="portfolio" kicker="Recent projects" title={title ?? "Work we're proud of"} />
      <div className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {list.map((p) => {
          const href = workHref ? workHref.replace("{id}", String(p.id)) : undefined;
          return (
            <a key={p.id} href={href} className="group block">
              <span className="relative block overflow-hidden rounded-[var(--rz-r-md)]">
                <ItemTools section="portfolio" id={p.id} shown={shown} />
                <Photo src={p.photos[0]?.url ?? null} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
                <span className="absolute left-3 top-3 rounded-[var(--rz-r-sm)] bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#111]">{p.trade?.name ?? "Project"}</span>
              </span>
              <span className="mt-3 block text-[17px] font-bold">{p.title}</span>
            </a>
          );
        })}
      </div>
      {!all && !view && (shop?.portfolio?.length ?? 0) > list.length ? <MoreLink page="work" k="portfolio/all" def="See all projects" /> : null}
    </div>
  );
}

function Products() {
  const { page, c } = useBiz();
  const [open, setOpen] = useState<ListingSummary | null>(null);
  // Chosen ones come ready from the API (they may not be among the newest); else the newest 10.
  const list = c.picks?.products ? (c.picked?.products ?? []) : (page?.listings ?? []).slice(0, 10);
  const shown = list.map((l) => l.id);
  return (
    <div className={WRAP}>
      <Heading id="products" kicker="Shop" title="Products we sell" />
      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
        {list.map((l) => (
          <a
            key={l.id}
            href={`#product-${l.id}`}
            onClick={(e) => {
              e.preventDefault();
              setOpen(l);
            }}
            className="group relative block text-left"
          >
            <ItemTools section="products" id={l.id} shown={shown} />
            <Photo src={l.photo?.url ?? null} className="aspect-square w-full rounded-[var(--rz-r-md)] transition group-hover:opacity-90" />
            <span className="mt-2.5 line-clamp-2 block text-[15px] font-semibold">{l.title}</span>
            <span className="mt-1 block text-[15px] font-extrabold">{naira(l.price / 100)}</span>
          </a>
        ))}
      </div>
      {open ? <ProductSheet item={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/**
 * A product, on the website itself: its photo, price and details, and ways to order or ask
 * about it (WhatsApp with the product written in, a call, or the request form).
 */
function ProductSheet({ item, onClose }: { item: ListingSummary; onClose: () => void }) {
  const { c, framed } = useBiz();
  const price = naira(item.price / 100);
  const wa = c.contact.whatsapp;
  const call = c.contact.phone ?? wa;
  const intl = (n: string) => {
    const d = n.replace(/\D/g, "");
    return d.startsWith("0") ? `234${d.slice(1)}` : d;
  };
  const message = `Hello, I'm interested in "${item.title}" (${price}). Is it still available?`;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  // The builder's preview may only know the basics (name, price, photo).
  const facts = [item.conditionLabel ?? null, item.brand ?? null, ...(item.highlights ?? []), item.isNegotiable ? "Price negotiable" : null].filter(Boolean) as string[];

  return (
    <div className={cn(framed ? "absolute" : "fixed", "inset-0 z-50 flex items-end justify-center @3xl:items-center @3xl:p-6")} role="dialog" aria-modal aria-label={item.title}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/50" />
      <div className="sp-in relative grid max-h-[92%] w-full max-w-3xl overflow-y-auto rounded-t-[var(--rz-r-lg)] bg-[var(--sv-bg)] text-[var(--sv-ink)] @3xl:grid-cols-2 @3xl:rounded-[var(--rz-r-lg)]">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111] shadow">
          <Icon name="close" className="h-5 w-5" />
        </button>
        <Photo src={item.photo?.url ?? null} className="aspect-square w-full @3xl:h-full" />
        <div className="flex flex-col p-6 @3xl:p-8">
          {item.category?.name ? <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">{item.category.name}</p> : null}
          <h3 className="mt-2 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{item.title}</h3>
          <p className="mt-3 text-[28px] font-black tracking-[-0.02em]">{price}</p>
          {facts.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {facts.map((f) => (
                <li key={f} className="rounded-full bg-[var(--sv-soft)] px-3 py-1.5 text-[13px] font-semibold">
                  {f}
                </li>
              ))}
            </ul>
          ) : null}
          {item.location?.city ? (
            <p className="mt-4 flex items-center gap-1.5 text-sm text-[var(--sv-muted)]">
              <Icon name="pin" className="h-4 w-4" />
              {item.location.city}, {item.location.state}
            </p>
          ) : null}
          <div className="mt-auto space-y-2.5 pt-7">
            {wa ? (
              <a href={`https://wa.me/${intl(wa)}?text=${encodeURIComponent(message)}`} {...newTab} className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--rz-r-btn)] bg-[#25D366] text-[15px] font-bold text-white">
                <Icon name="whatsapp" className="h-5 w-5" />
                Order on WhatsApp
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new CustomEvent("rz-request", { detail: item.title.slice(0, 80) }));
                window.setTimeout(() => document.getElementById("request")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
              }}
              className={cn(btn("solid", "lg"), "w-full")}
            >
              Ask about this
            </button>
            {call ? (
              <a href={`tel:${call.replace(/\s/g, "")}`} className="flex h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-[var(--sv-muted)] hover:text-[var(--sv-ink)]">
                <Icon name="phone" className="h-4 w-4" />
                Call {call}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- reviews, kind words ------------------------------ */

type Voice = { name: string; role: string | null; quote: string; rating: number | null; photo: string | null };

export function Voices({ k }: { k: "testimonials" | "reviews" }) {
  const { c, shop, rating } = useBiz();
  const { design } = useSvc();
  // Rezlify reviews: the ones the owner chose (never edited), else the latest.
  const reviews = c.picks?.reviews ? (c.picked?.reviews ?? []) : (shop?.serviceReviews?.latest ?? []);
  const voices: (Voice & { id?: number })[] =
    k === "testimonials"
      ? c.testimonials.map((t) => ({ name: t.name, role: t.role, quote: t.quote, rating: t.rating, photo: t.photoUrl ?? null }))
      : reviews.filter((r) => r.comment).map((r) => ({ id: r.id, name: r.reviewer.name, role: r.service?.trade ?? null, quote: r.comment!, rating: r.rating, photo: r.reviewer.avatarUrl }));
  const shownReviews = voices.map((v) => v.id).filter((id): id is number => id !== undefined);
  const score = design(k) === "score" && rating;
  const title = k === "reviews" ? "What customers say on Rezlify" : "Kind words from customers";
  return (
    <div className={WRAP}>
      <Heading id={k} kicker={k === "reviews" ? "Reviews" : "Testimonials"} title={title} />
      <div className={cn("grid gap-4 @3xl:gap-5", score ? "@5xl:grid-cols-[0.8fr_1fr_1fr]" : "@3xl:grid-cols-2 @5xl:grid-cols-3")}>
        {score ? (
          <div className="flex flex-col justify-between gap-8 rounded-[var(--rz-r-md)] bg-[var(--sv-accent)] p-8 text-[var(--accent-ink)]">
            <div>
              <p className="text-[80px] font-black leading-none tracking-[-0.04em]">{rating.average.toFixed(1)}</p>
              <p className="mt-3 tracking-[0.2em]">★★★★★</p>
            </div>
            <p className="text-[15px] font-semibold">From {rating.count} verified reviews on Rezlify</p>
          </div>
        ) : null}
        {voices.slice(0, score ? 2 : 9).map((v, i) => (
          <figure key={i} className={cn(card, "group relative flex flex-col gap-5 p-7")}>
            {v.id !== undefined ? <ItemTools section="reviews" id={v.id} shown={shownReviews} /> : null}
            {v.rating ? <Stars value={v.rating} /> : null}
            <blockquote className="text-[17px] leading-relaxed">“{v.quote}”</blockquote>
            <figcaption className="mt-auto flex items-center gap-3 text-sm">
              {v.photo ? <Img src={v.photo} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sv-accent-soft)] font-bold text-[var(--accent-text)]">{v.name.slice(0, 1)}</span>}
              <span>
                <b className="block">{v.name}</b>
                {v.role ? <span className="text-[var(--sv-muted)]">{v.role}</span> : null}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------- areas --------------------------------- */

function Hours() {
  const { c } = useBiz();
  if (!c.contact.hours) return null;
  return (
    <div className={cn(card, "p-7")}>
      <p className="flex items-center gap-2 text-[18px] font-bold">
        <Icon name="clock" className="h-5 w-5 text-[var(--accent-text)]" />
        <T k="areas/hours" def="Working hours" max={40} />
      </p>
      <p className="mt-4 whitespace-pre-line leading-relaxed text-[var(--sv-muted)]">{c.contact.hours.replace(/;\s*/g, "\n")}</p>
    </div>
  );
}

export function Areas() {
  const { c, place, shop } = useBiz();
  const { design } = useSvc();
  const areas = c.areas ?? [];
  const chips = (
    <div className="flex flex-wrap gap-2">
      {areas.map((a) => (
        <span key={a} className="rounded-full bg-[var(--sv-accent-soft)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-text)]">
          {a}
        </span>
      ))}
    </div>
  );
  const travel = shop?.artisan?.travelKm ? `${place || "Our base"} and up to ${shop.artisan.travelKm} km` : place;
  if (design("areas") === "cards") {
    const address = c.contact.showAddress ? shop?.address : null;
    return (
      <div className={WRAP}>
        <Heading id="areas" kicker="Where and when" title="Areas we cover" />
        <div className="grid gap-4 @3xl:grid-cols-3 @3xl:gap-5">
          <div className={cn(card, "p-7")}>
            <p className="flex items-center gap-2 text-[18px] font-bold">
              <Icon name="pin" className="h-5 w-5 text-[var(--accent-text)]" />
              <T k="areas/travel" def={travel || "We come to you"} max={80} />
            </p>
            <div className="mt-4">{chips}</div>
          </div>
          <Hours />
          {address || c.contact.phone ? (
            <div className={cn(card, "p-7")}>
              <T k="areas/visit" def="Visit or call" as="p" max={40} className="block text-[18px] font-bold" />
              <div className="mt-4 space-y-2 text-[var(--sv-muted)]">
                {address ? <p>{address}</p> : null}
                {c.contact.phone ? <p>{c.contact.phone}</p> : null}
                {c.contact.email ? <p>{c.contact.email}</p> : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
  return (
    <div className={WRAP}>
      <Heading id="areas" kicker="Where and when" title="Areas we cover" />
      <div className="grid gap-4 @3xl:grid-cols-[1.2fr_1fr] @3xl:gap-5">
        <div className={cn(card, "p-7")}>
          <T k="areas/travel" def={travel} as="p" max={80} className="block text-[18px] font-bold" />
          <div className="mt-4">{chips}</div>
        </div>
        <Hours />
      </div>
    </div>
  );
}

/* ----------------------------------- faq ----------------------------------- */

export function Faq() {
  const { c } = useBiz();
  const { design } = useSvc();
  const split = design("faq") === "split";
  const list = (
    <div className="divide-y divide-[var(--sv-line)] border-y border-[var(--sv-line)]">
      {c.faq.map((f, i) => (
        <details key={i} open={i === 0} className="group py-5">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[18px] font-bold">
            <EditText path={`faq.${i}.q`} value={f.q} max={120} />
            <span className="mt-0.5 text-2xl font-normal leading-none text-[var(--accent-text)] group-open:rotate-45">+</span>
          </summary>
          <EditText path={`faq.${i}.a`} value={f.a} as="p" multiline max={600} className="mt-3 block whitespace-pre-line leading-relaxed text-[var(--sv-muted)]" />
        </details>
      ))}
    </div>
  );
  if (split) {
    return (
      <div className={cn(WRAP, "grid gap-8 @5xl:grid-cols-[0.8fr_1.2fr] @5xl:gap-16")}>
        <Heading id="faq" kicker="FAQ" title="Questions, answered" />
        {list}
      </div>
    );
  }
  return (
    <div className={WRAP}>
      <Heading id="faq" kicker="FAQ" title="Questions, answered" center />
      <div className="mx-auto max-w-3xl">{list}</div>
    </div>
  );
}

/* ------------------------------ closing band ------------------------------ */

export function Cta() {
  const { c } = useBiz();
  const book = useBook();
  const { design, spec } = useSvc();
  const cta = c.cta!;
  if (design("cta") === "band") {
    return (
      <div className="relative isolate overflow-hidden bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]">
        <span aria-hidden className="absolute inset-y-0 right-0 -z-10 hidden w-[42%] bg-[var(--sv-accent)] [clip-path:polygon(35%_0,100%_0,100%_100%,0_100%)] @3xl:block" />
        <div className={cn(WRAP, "py-20 @3xl:py-28")}>
          <EditText path="cta.title" value={cta.title} as="h2" max={80} className={cn("block max-w-2xl break-words text-[36px] font-black leading-[1] tracking-[-0.03em] @3xl:text-[56px]", spec.caps && "uppercase")} />
          <EditText path="cta.text" value={cta.text} as="p" max={160} className="mt-5 block max-w-xl text-[17px] text-[var(--sv-dark-ink)]/70" placeholder="Add a short line" />
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
              {book.label}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
            <QuickLink kind="ghost-dark" />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={cn(WRAP, "py-[calc(var(--rz-sec)*0.5)]")}>
      <div className="relative isolate flex flex-col justify-between gap-8 overflow-hidden rounded-[var(--rz-r-lg)] bg-[var(--sv-dark)] p-9 text-[var(--sv-dark-ink)] @3xl:flex-row @3xl:items-center @3xl:p-16">
        <span aria-hidden className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[var(--sv-accent)] opacity-50 blur-3xl" />
        <div>
          <EditText path="cta.title" value={cta.title} as="h2" max={80} className="block max-w-xl break-words text-[32px] font-extrabold leading-[1.06] tracking-[-0.03em] @3xl:text-[46px]" />
          <EditText path="cta.text" value={cta.text} as="p" max={160} className="mt-4 block max-w-lg text-[var(--sv-dark-ink)]/70" placeholder="Add a short line" />
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={book.href} {...(book.external ? newTab : {})} className={btn("solid", "lg")}>
            {book.label}
            <Icon name="arrow" className="h-4 w-4" />
          </a>
          <QuickLink kind="brand" />
        </div>
      </div>
    </div>
  );
}

/* --------------------------- request, contact --------------------------- */

export function RequestSection({ preset = null }: { preset?: string | null }) {
  const { design } = useSvc();
  const { c } = useBiz();
  if (design("request") === "split") {
    return (
      <div className={cn(WRAP, "grid items-start gap-10 @5xl:grid-cols-2 @5xl:gap-16")}>
        <div>
          <Heading id="request" kicker="Get a quote" title="Tell us what you need" intro="Send a quick request and we'll reply with a price and a time that suits you." />
          {c.contact.hours ? <p className="-mt-4 text-sm text-[var(--sv-muted)]">{c.contact.hours}</p> : null}
        </div>
        <RequestForm title="Request a free quote" preset={preset} />
      </div>
    );
  }
  return (
    <div className={cn(WRAP, "max-w-[720px]")}>
      <Heading id="request" kicker="Get a quote" title="Tell us what you need" center />
      <RequestForm title="Request a free quote" preset={preset} className="shadow-[0_30px_70px_-40px_rgb(15_23_42/0.45)]" />
    </div>
  );
}

export function Contact() {
  const { c, shop } = useBiz();
  const intl = (n: string) => {
    const d = n.replace(/\D/g, "");
    return d.startsWith("0") ? `234${d.slice(1)}` : d;
  };
  const items = [
    c.contact.whatsapp ? { icon: "whatsapp" as const, label: "WhatsApp", value: c.contact.whatsapp, href: `https://wa.me/${intl(c.contact.whatsapp)}` } : null,
    c.contact.phone ? { icon: "phone" as const, label: "Call", value: c.contact.phone, href: `tel:${c.contact.phone}` } : null,
    c.contact.email ? { icon: "mail" as const, label: "Email", value: c.contact.email, href: `mailto:${c.contact.email}` } : null,
    c.contact.showAddress && shop?.address ? { icon: "pin" as const, label: "Visit", value: [shop.address, shop.city].filter(Boolean).join(", "), href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([shop.address, shop.city, shop.state].filter(Boolean).join(", "))}` } : null,
  ].filter(Boolean) as { icon: "whatsapp" | "phone" | "mail" | "pin"; label: string; value: string; href: string }[];
  return (
    <div className={WRAP}>
      <Heading id="contact" kicker="Contact" title="Get in touch" />
      <div className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-4">
        {items.map((it) => (
          <a key={it.label} href={it.href} {...(it.href.startsWith("http") ? newTab : {})} className={cn(card, "p-6 transition hover:border-[var(--sv-accent)]")}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--sv-accent-soft)] text-[var(--accent-text)]">
              <Icon name={it.icon} className="h-5 w-5" />
            </span>
            <span className="mt-5 block text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--sv-muted)]">{it.label}</span>
            <span className="mt-1 block break-words font-bold">{it.value}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------- footer --------------------------------- */

function Footer() {
  const { c, name, site, shop, accent, framed } = useBiz();
  const { spec } = useSvc();
  const nav = useNav();
  const offers = useOffers();
  const shopName = shop?.name ?? site.shop.name;
  return (
    <footer className={cn("bg-[var(--sv-dark)] text-[var(--sv-dark-ink)]", !framed && "pb-24 @2xl:pb-0")}>
      <div className={cn(WRAP, "grid gap-10 py-16 @3xl:grid-cols-[1.6fr_1fr_1fr_1fr] @3xl:py-20")}>
        <div>
          <BrandLogo brand={brandOf(c.brand, shopName)} shopName={shopName} shopPhoto={site.shop.logoUrl ?? shop?.profilePhotoUrl ?? null} accent={accent} size={36} letterFallback nameClass={cn("text-[18px] font-extrabold text-[var(--sv-dark-ink)]", spec.caps && "uppercase")} />
          <T k="footer/text" def={c.headline?.trim() || name} as="p" max={160} className="mt-4 block max-w-xs leading-relaxed text-[var(--sv-dark-ink)]/60" />
        </div>
        {offers.length ? (
          <div>
            <T k="footer/services" def="Services" as="p" max={30} className="block text-[13px] font-bold uppercase tracking-[0.12em]" />
            <ul className="mt-4 space-y-2.5 text-[var(--sv-dark-ink)]/65">
              {offers.slice(0, 5).map((o) => (
                <li key={o.key}>{o.href ? <a href={o.href} className="hover:text-[var(--sv-dark-ink)]">{o.title}</a> : o.title}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div>
          <T k="footer/company" def="Company" as="p" max={30} className="block text-[13px] font-bold uppercase tracking-[0.12em]" />
          <ul className="mt-4 space-y-2.5 text-[var(--sv-dark-ink)]/65">
            {nav.map((n) => (
              <li key={n.label}>
                <a href={n.href} className="hover:text-[var(--sv-dark-ink)]">
                  <T k={`nav/${n.key}`} def={n.label} max={24} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <T k="footer/contact" def="Contact" as="p" max={30} className="block text-[13px] font-bold uppercase tracking-[0.12em]" />
          <ul className="mt-4 space-y-2.5 text-[var(--sv-dark-ink)]/65">
            {c.contact.phone ? <li>{c.contact.phone}</li> : null}
            {c.contact.email ? <li className="break-words">{c.contact.email}</li> : null}
            {c.contact.showAddress && shop?.address ? <li>{shop.address}</li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className={cn(WRAP, "flex flex-col gap-2 py-6 text-[13px] text-[var(--sv-dark-ink)]/55 @2xl:flex-row @2xl:justify-between")}>
          <span>
            © {new Date().getFullYear()} {shopName}
          </span>
          <span>Verified on Rezlify</span>
        </div>
      </div>
    </footer>
  );
}

/* -------------------------------- phone bar -------------------------------- */

function MobileBar() {
  const { quick, framed } = useBiz();
  const book = useBook();
  if (framed) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--sv-line)] bg-[var(--sv-bg)]/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur-xl @2xl:hidden">
      <div className="flex gap-2.5">
        {quick && quick.href !== book.href ? <QuickLink kind="brand" size="md" className="flex-1" /> : null}
        <a href={book.href} {...(book.external ? newTab : {})} className={cn(btn("solid"), "flex-[1.4]")}>
          {book.label}
        </a>
      </div>
    </div>
  );
}

/** An offer's title or description: editable when it's from their own price list. */
function OfferText({ o, field, className, as = "span" }: { o: { i: number | null; title: string; text: string | null }; field: "title" | "description"; className?: string; as?: "span" | "h3" }) {
  const value = field === "title" ? o.title : o.text;
  if (o.i === null) return value ? <span className={className}>{value}</span> : null;
  return <EditText path={`offerings.${o.i}.${field}`} value={value} as={as} className={className} max={field === "title" ? 60 : 240} placeholder={field === "title" ? "Service name" : "Add a short description"} multiline={field === "description"} />;
}

/** A service's photo (placed by the owner, else from the pool). The tile's button sits on the tile. */
export function OfferPhoto({ i, className }: { i: number; className?: string }) {
  const p = useSlot(`offer${i}`, i + 1);
  return <Photo src={p.src} x={p.x} y={p.y} className={className} />;
}

/**
 * A trust badge, editable on the preview. Changing one of Rezlify's automatic badges turns the
 * whole shown list into the owner's own (so the others stay as they were); emptying one removes it.
 */
function BadgeText({ list, i }: { list: string[]; i: number }) {
  return <EditText path={`badges:${i}:${encodeURIComponent(JSON.stringify(list))}`} value={list[i]} max={40} placeholder="Trust badge" />;
}
