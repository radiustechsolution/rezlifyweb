"use client";

/* eslint-disable @next/next/no-img-element -- photos come from several hosts and must work on any domain */

import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/format";
import type { ShopPage } from "@/lib/server/shops";
import type { SiteContent, SitePublic, SiteSection, SocialKey } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * A business webpage: the owner's settings (colours, layout, texts, sections, testimonials…) around
 * what the business already has on Rezlify. Buying, booking and chatting go back to Rezlify, so
 * payments stay protected. Used for the public page (name.rezlify.com) and the builder's live preview.
 */

type Props = {
  content: SiteContent;
  site: Pick<SitePublic, "shop">;
  page: ShopPage | null;
  /** Where Rezlify links go: https://www.rezlify.com on the live site. */
  rezlify: string;
  /** The builder's phone preview: one column. */
  compact?: boolean;
};

type IconName = SocialKey | "whatsapp" | "phone" | "mail" | "pin" | "clock" | "shield" | "star" | "arrow" | "plus" | "quote" | "bag";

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
  quote: "M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6",
  bag: "M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2",
};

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
  if (!src || failed) return <span className={cn("block bg-black/5", className)} aria-hidden />;
  return <img ref={ref} src={src} alt={alt} className={className} onError={() => setFailed(true)} referrerPolicy="no-referrer" loading="lazy" />;
}

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex text-[var(--site-accent)]" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" className={className} fill={i <= Math.round(value)} />
      ))}
    </span>
  );
}

const waLink = (n: string) => `https://wa.me/234${n.replace(/^0/, "")}`;
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

type Ctx = {
  c: SiteContent;
  page: ShopPage | null;
  dark: boolean;
  compact: boolean;
  rezlify: string;
  shopUrl: string;
  address: string | null;
  place: string;
  /** The main way to get in touch: WhatsApp if they gave it, else book/shop on Rezlify. */
  primary: { href: string; label: string; icon: IconName };
  offersServices: boolean;
};

export function SitePage({ content: c, site, page, rezlify, compact = false }: Props) {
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
  const secondary = offersServices ? { href: `${shopUrl}/book`, label: "Book on Rezlify" } : { href: shopUrl, label: "See all products" };

  const ctx: Ctx = { c, page, dark, compact, rezlify, shopUrl, address: site.shop.address, place, primary, offersServices };
  const on = c.sections.filter((s) => s.on && hasContent(s.key, ctx)).map((s) => s.key);
  const wrap = compact ? "px-5" : "mx-auto max-w-6xl px-5 @2xl:px-8";
  const navKeys = on.filter((k) => ["services", "products", "offerings", "packages", "portfolio", "gallery", "testimonials", "faq", "contact"].includes(k)).slice(0, 6);

  // Alternate soft backgrounds between plain sections, so the page has rhythm.
  let shade = false;

  return (
    // @container: the page adapts to its own width (the builder's preview box, or the whole window).
    <div style={{ ["--site-accent" as string]: accent }} className={cn("@container min-h-full font-sans antialiased", dark ? "bg-[#0E1312] text-white" : "bg-white text-[#141917]")}>
      {/* Top bar */}
      <header className={cn("sticky top-0 z-20 border-b backdrop-blur-md", dark ? "border-white/10 bg-[#0E1312]/80" : "border-black/[0.06] bg-white/80")}>
        <div className={cn(wrap, "flex h-16 items-center gap-3")}>
          {logo ? (
            <Img src={logo} className="h-9 w-9 rounded-full object-cover ring-1 ring-black/10" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--site-accent)] text-sm font-bold text-white">{name.charAt(0)}</span>
          )}
          <span className="truncate text-[15px] font-bold tracking-tight">{name}</span>
          {!compact ? (
            <nav className="ml-auto hidden items-center gap-6 text-sm font-medium @5xl:flex">
              {navKeys.map((k) => (
                <a key={k} href={`#${k}`} className={dark ? "text-white/65 hover:text-white" : "text-black/55 hover:text-black"}>
                  {navLabel(k)}
                </a>
              ))}
            </nav>
          ) : null}
          <a href={primary.href} target="_blank" rel="noopener noreferrer" className={cn("ml-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--site-accent)] px-4 text-[13px] font-semibold text-white shadow-sm", !compact && "@5xl:ml-2")}>
            <Icon name={primary.icon} />
            {c.contact.whatsapp ? "WhatsApp" : offersServices ? "Book" : "Shop"}
          </a>
        </div>
      </header>

      <Hero c={c} dark={dark} compact={compact} wrap={wrap} headline={headline} name={name} trade={trade} place={place} primary={primary} secondary={secondary} verified={site.shop.isVerified} rating={shop?.serviceReviews?.summary ?? (shop?.owner.ratingCount ? { average: shop.owner.ratingAvg, count: shop.owner.ratingCount } : null)} />

      {on.map((key) => {
        // Bands with their own background don't count towards the alternating.
        const ownBg = key === "highlights" || key === "cta";
        if (!ownBg) shade = !shade;
        return (
          <section
            key={key}
            id={key}
            className={cn(
              "scroll-mt-20",
              ownBg ? "" : compact ? "py-12" : "py-16 @2xl:py-24",
              !ownBg && !shade ? (dark ? "bg-white/[0.025]" : "bg-[#F7F8F6]") : "",
            )}
          >
            <SectionBody k={key} ctx={ctx} wrap={wrap} />
          </section>
        );
      })}

      <footer className={cn("border-t py-10 text-sm", dark ? "border-white/10 text-white/55" : "border-black/[0.06] text-black/50")}>
        <div className={cn(wrap, "flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between")}>
          <div className="flex items-center gap-3">
            <span>
              © {new Date().getFullYear()} {name}
            </span>
            <Socials c={c} dark={dark} small />
          </div>
          <a href={shopUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
            <Icon name="shield" className="h-4 w-4 text-[var(--site-accent)]" />
            {site.shop.isVerified ? "Verified on Rezlify" : "On Rezlify"} · pay safely through Rezlify
          </a>
        </div>
      </footer>
    </div>
  );
}

/* ---------------------------------- hero ---------------------------------- */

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
  secondary: { href: string; label: string };
  verified: boolean;
  rating: { average: number; count: number } | null;
}) {
  const sub = [trade, place].filter(Boolean).join(" · ");
  const onPhoto = c.theme.layout === "bold";
  const buttons = (
    <div className={cn("mt-8 flex flex-wrap gap-3", c.theme.layout === "minimal" && "justify-center")}>
      <a href={primary.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--site-accent)] px-6 text-[15px] font-semibold text-white shadow-lg shadow-black/10 transition-transform hover:-translate-y-0.5">
        <Icon name={primary.icon} />
        {primary.label}
      </a>
      <a
        href={secondary.href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn("inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold ring-1 transition-colors", onPhoto ? "text-white ring-white/40 hover:bg-white/10" : dark ? "ring-white/20 hover:bg-white/5" : "ring-black/15 hover:bg-black/[0.03]")}
      >
        {secondary.label}
        <Icon name="arrow" />
      </a>
    </div>
  );
  const proof = (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-sm", c.theme.layout === "minimal" && "justify-center", onPhoto ? "text-white/85" : dark ? "text-white/70" : "text-black/60")}>
      {verified ? (
        <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", onPhoto || dark ? "bg-white/10 text-white" : "bg-[color-mix(in_srgb,var(--site-accent)_10%,white)] text-[var(--site-accent)]")}>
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
  const big = compact ? "text-[34px]" : "text-[42px] @2xl:text-6xl";

  if (c.theme.layout === "bold") {
    return (
      <div className={cn("relative isolate overflow-hidden", compact ? "min-h-[440px]" : "min-h-[620px]")}>
        {c.heroPhotoUrl ? <Img src={c.heroPhotoUrl} className="absolute inset-0 -z-10 h-full w-full object-cover" /> : <span className="absolute inset-0 -z-10 bg-[var(--site-accent)]" />}
        <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/10" />
        <div className={cn(wrap, "flex flex-col justify-end py-14 text-white", compact ? "min-h-[440px]" : "min-h-[620px] @2xl:py-20")}>
          {proof}
          <h1 className={cn("mt-5 max-w-4xl font-extrabold leading-[1.02] tracking-[-0.035em]", big)}>{headline}</h1>
          {sub ? <p className="mt-4 text-lg text-white/80">{headline !== name ? `${name} · ${sub}` : sub}</p> : null}
          {buttons}
        </div>
      </div>
    );
  }

  if (c.theme.layout === "minimal") {
    return (
      <div className={cn("relative overflow-hidden", dark ? "" : "bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--site-accent)_9%,white),white_60%)]")}>
        <div className={cn(wrap, "py-20 text-center", !compact && "@2xl:py-32")}>
          {proof}
          <h1 className={cn("mx-auto mt-6 max-w-4xl font-extrabold leading-[1.04] tracking-[-0.035em]", big)}>{headline}</h1>
          {headline !== name ? <p className={cn("mt-4 text-lg font-semibold", dark ? "text-white/75" : "text-black/70")}>{name}</p> : null}
          {sub ? <p className={cn("mt-1", dark ? "text-white/55" : "text-black/50")}>{sub}</p> : null}
          {buttons}
        </div>
      </div>
    );
  }

  // classic: words on one side, the photo on the other
  return (
    <div className={cn(wrap, "grid items-center gap-10 py-14", !compact && "@2xl:py-24 @5xl:grid-cols-[1.05fr_1fr] @5xl:gap-16")}>
      <div>
        {proof}
        <h1 className={cn("mt-6 font-extrabold leading-[1.04] tracking-[-0.035em]", big)}>{headline}</h1>
        {headline !== name ? <p className={cn("mt-4 text-lg font-semibold", dark ? "text-white/80" : "text-black/70")}>{name}</p> : null}
        {sub ? <p className={cn("mt-1", dark ? "text-white/55" : "text-black/50")}>{sub}</p> : null}
        {buttons}
      </div>
      {c.heroPhotoUrl ? (
        <div className="relative">
          <span className="absolute -inset-3 -z-0 rounded-[36px] bg-[color-mix(in_srgb,var(--site-accent)_14%,transparent)]" aria-hidden />
          <Img src={c.heroPhotoUrl} className={cn("relative w-full rounded-[30px] object-cover shadow-2xl shadow-black/15", compact ? "aspect-[4/3]" : "aspect-[4/3] @5xl:aspect-[5/6]")} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------- sections -------------------------------- */

function Title({ kicker, children, dark, center = false, action }: { kicker: string; children: React.ReactNode; dark: boolean; center?: boolean; action?: React.ReactNode }) {
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-4", center && "justify-center text-center")}>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--site-accent)]">{kicker}</p>
        <h2 className={cn("mt-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-[-0.025em] @2xl:text-4xl", dark ? "text-white" : "text-[#141917]")}>{children}</h2>
      </div>
      {action}
    </div>
  );
}

function SectionBody({ k, ctx, wrap }: { k: SiteSection; ctx: Ctx; wrap: string }) {
  const { c, page, dark, compact, rezlify, shopUrl } = ctx;
  const shop = page?.shop;
  const muted = dark ? "text-white/65" : "text-black/60";
  const card = cn("rounded-3xl ring-1", dark ? "bg-white/[0.04] ring-white/10" : "bg-white ring-black/[0.07] shadow-[0_1px_2px_rgb(0_0_0/0.04)]");
  const grid3 = compact ? "grid gap-4" : "grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3";
  const accentBtn = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--site-accent)] px-5 text-sm font-semibold text-white";

  switch (k) {
    case "about": {
      const photo = c.galleryPhotos?.[0]?.url;
      return (
        <div className={cn(wrap, "grid gap-10", !compact && photo && "@5xl:grid-cols-[1fr_1fr] @5xl:items-center @5xl:gap-16")}>
          <div>
            <Title kicker="About" dark={dark}>
              Who we are
            </Title>
            <p className={cn("-mt-4 whitespace-pre-line text-lg leading-relaxed", muted)}>{c.about}</p>
          </div>
          {!compact && photo ? <Img src={photo} className="aspect-[4/3] w-full rounded-[28px] object-cover" /> : null}
        </div>
      );
    }

    case "highlights":
      return (
        <div className={cn("py-12", dark ? "bg-white/[0.04]" : "bg-[color-mix(in_srgb,var(--site-accent)_7%,white)]")}>
          <div className={cn(wrap, "grid gap-8", compact ? "grid-cols-2" : c.highlights.length >= 4 ? "grid-cols-2 @5xl:grid-cols-4" : "grid-cols-2 @2xl:grid-cols-3")}>
            {c.highlights.map((h) => (
              <div key={`${h.value}${h.label}`}>
                <p className="text-4xl font-extrabold tracking-[-0.03em] text-[var(--site-accent)] @2xl:text-5xl">{h.value}</p>
                <p className={cn("mt-1 text-sm font-medium", muted)}>{h.label}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "products":
      return (
        <div className={wrap}>
          <Title kicker="Shop" dark={dark} action={(page?.total ?? 0) > 8 ? <a href={shopUrl} target="_blank" rel="noopener noreferrer" className={cn("inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--site-accent)]")}>See all {page?.total}<Icon name="arrow" /></a> : undefined}>
            Products
          </Title>
          <div className={compact ? "grid grid-cols-2 gap-3" : "grid grid-cols-2 gap-5 @2xl:grid-cols-3 @5xl:grid-cols-4"}>
            {(page?.listings ?? []).slice(0, 8).map((l) => (
              <a key={l.id} href={`${rezlify}/item/${l.slug}-${l.id}`} target="_blank" rel="noopener noreferrer" className={cn(card, "group overflow-hidden")}>
                <span className="block overflow-hidden">
                  <Img src={l.photo?.url} className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                </span>
                <span className="block p-4">
                  <span className="line-clamp-2 text-sm font-semibold">{l.title}</span>
                  <span className="mt-1.5 block font-bold text-[var(--site-accent)]">{formatNaira(l.price)}</span>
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
              <div key={t.name} className={cn(card, "p-6")}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] text-lg font-extrabold text-[var(--site-accent)]">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-5 text-xl font-bold">{t.name}</p>
                <p className={cn("mt-1.5 text-sm", muted)}>{(a?.modes ?? []).map((m) => modes[m] ?? m).join(" · ")}</p>
                {a?.yearsExperience ? <p className={cn("mt-1 text-sm", muted)}>{a.yearsExperience}+ years of experience</p> : null}
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {shop?.ranking?.stars ? (
              <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", muted)}>
                <Icon name="star" className="h-4 w-4 text-[var(--site-accent)]" fill />
                {shop.ranking.stars} stars from jobs on Rezlify
              </span>
            ) : null}
            {(shop?.awards ?? []).slice(0, 4).map((w) => (
              <span key={`${w.title}${w.period}`} className="rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] px-3 py-1 text-xs font-semibold text-[var(--site-accent)]">
                🏆 {w.title} · {w.period}
              </span>
            ))}
          </div>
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
            {c.offerings.map((o) => (
              <div key={o.title} className={cn(card, "flex flex-col p-6")}>
                <p className="text-lg font-bold">{o.title}</p>
                {o.description ? <p className={cn("mt-2 flex-1 text-sm leading-relaxed", muted)}>{o.description}</p> : <span className="flex-1" />}
                {o.price !== null ? (
                  <p className="mt-5 text-sm">
                    {o.from ? <span className={muted}>From </span> : null}
                    <span className="text-2xl font-extrabold text-[var(--site-accent)]">{naira(o.price)}</span>
                  </p>
                ) : null}
              </div>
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
            {(shop?.packages ?? []).map((p) => (
              <div key={p.id} className={cn(card, "flex flex-col p-6")}>
                <p className="text-lg font-bold">{p.title}</p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--site-accent)]">{naira(p.price)}</p>
                <p className={cn("mt-3 text-sm leading-relaxed", muted)}>{p.description}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm">
                  {p.includes.slice(0, 6).map((i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-0.5 text-[var(--site-accent)]">✓</span>
                      {i}
                    </li>
                  ))}
                </ul>
                <p className={cn("mt-4 text-xs", muted)}>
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

    case "portfolio":
      return (
        <div className={wrap}>
          <Title kicker="Portfolio" dark={dark}>
            Work we&apos;re proud of
          </Title>
          <div className={grid3}>
            {(shop?.portfolio ?? []).map((p) => (
              <div key={p.id} className={cn(card, "group overflow-hidden")}>
                <span className="block overflow-hidden">
                  <Img src={p.photos[0]?.url} className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                </span>
                <div className="p-5">
                  <p className="font-bold">{p.title}</p>
                  {p.description ? <p className={cn("mt-1 line-clamp-3 text-sm", muted)}>{p.description}</p> : null}
                  {p.verified ? (
                    <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--site-accent)]">
                      <Icon name="shield" className="h-3.5 w-3.5" />
                      Done through Rezlify
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "gallery":
      return (
        <div className={wrap}>
          <Title kicker="Gallery" dark={dark}>
            A look inside
          </Title>
          <div className={compact ? "columns-2 gap-3" : "columns-2 gap-4 @3xl:columns-3"}>
            {(c.galleryPhotos ?? []).map((p, i) => (
              <Img key={p.id} src={p.url} className={cn("mb-4 w-full break-inside-avoid rounded-2xl object-cover", i % 3 === 0 ? "aspect-[3/4]" : i % 3 === 1 ? "aspect-square" : "aspect-[4/3]")} />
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
          <div className={compact ? "grid gap-4" : "columns-1 gap-5 @2xl:columns-2 @5xl:columns-3"}>
            {c.testimonials.map((t, i) => (
              <figure key={`${t.name}${i}`} className={cn(card, "mb-5 break-inside-avoid p-6")}>
                <span className="block font-serif text-5xl leading-[0.6] text-[var(--site-accent)]" aria-hidden>
                  &ldquo;
                </span>
                {t.rating ? (
                  <div className="mt-3">
                    <Stars value={t.rating} />
                  </div>
                ) : null}
                <blockquote className="mt-3 text-[15px] leading-relaxed">{t.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  {t.photoUrl ? (
                    <Img src={t.photoUrl} className="h-11 w-11 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--site-accent)_14%,transparent)] font-bold text-[var(--site-accent)]">{t.name.charAt(0)}</span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{t.name}</span>
                    {t.role ? <span className={cn("block truncate text-xs", muted)}>{t.role}</span> : null}
                  </span>
                  {t.social?.url ? (
                    <a href={t.social.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`${t.name} on ${t.social.network}`} className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1", dark ? "ring-white/15 hover:bg-white/10" : "ring-black/10 hover:bg-black/[0.04]")}>
                      <Icon name={t.social.network} />
                    </a>
                  ) : null}
                </figcaption>
              </figure>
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
          <div className={cn("grid gap-6", !compact && "@5xl:grid-cols-[280px_1fr]")}>
            <div className={cn(card, "p-6")}>
              <p className="text-5xl font-extrabold tracking-tight">{avg.toFixed(1)}</p>
              <div className="mt-2">
                <Stars value={avg} className="h-5 w-5" />
              </div>
              <p className={cn("mt-2 text-sm", muted)}>
                From {count} review{count === 1 ? "" : "s"} by real customers who paid through Rezlify.
              </p>
            </div>
            {r?.latest?.length ? (
              <div className={compact ? "grid gap-4" : "grid gap-4 @2xl:grid-cols-2"}>
                {r.latest.slice(0, 4).map((rv) => (
                  <figure key={rv.id} className={cn(card, "p-5")}>
                    <Stars value={rv.rating} />
                    {rv.comment ? <blockquote className="mt-2 text-sm leading-relaxed">“{rv.comment}”</blockquote> : null}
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
              <details key={`${f.q}${i}`} className={cn(card, "group px-6 py-1")} open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Icon name="plus" className="h-5 w-5 shrink-0 text-[var(--site-accent)] transition-transform group-open:rotate-45" />
                </summary>
                <p className={cn("whitespace-pre-line pb-5 text-[15px] leading-relaxed", muted)}>{f.a}</p>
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
        <div className={compact ? "px-5 py-10" : "mx-auto max-w-6xl px-5 py-16 @2xl:px-8"}>
          <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--site-accent)] px-8 py-14 text-center text-white @2xl:px-16">
            <span className="absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-white/10" aria-hidden />
            <span className="absolute -bottom-20 -left-10 -z-10 h-56 w-56 rounded-full bg-black/10" aria-hidden />
            <h2 className={cn("mx-auto max-w-2xl font-extrabold leading-tight tracking-[-0.025em]", compact ? "text-2xl" : "text-3xl @2xl:text-4xl")}>{cta.title}</h2>
            {cta.text ? <p className="mx-auto mt-3 max-w-xl text-white/85">{cta.text}</p> : null}
            <a href={button.href} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#141917] shadow-lg">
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
          <div className={compact ? "grid gap-3" : "grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3"}>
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

function Socials({ c, dark, small = false }: { c: SiteContent; dark: boolean; small?: boolean }) {
  const socials = (Object.entries(c.socials) as [SocialKey, string | null][]).filter(([, v]) => v);
  if (!socials.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {socials.map(([key, url]) => (
        <a key={key} href={url!} target="_blank" rel="noopener noreferrer" aria-label={key} className={cn("flex items-center justify-center rounded-full ring-1 transition-colors", small ? "h-8 w-8" : "h-11 w-11", dark ? "ring-white/15 hover:bg-white/10" : "ring-black/10 hover:bg-black/[0.04]")}>
          <Icon name={key} className={small ? "h-4 w-4" : "h-5 w-5"} />
        </a>
      ))}
    </div>
  );
}

function ContactRow({ icon, label, value, href, card }: { icon: IconName; label: string; value: string; href?: string; card: string }) {
  const body = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] text-[var(--site-accent)]">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-wide opacity-55">{label}</span>
        <span className="block truncate font-semibold">{value}</span>
      </span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(card, "flex items-center gap-3 p-5 transition-opacity hover:opacity-90")}>
      {body}
    </a>
  ) : (
    <div className={cn(card, "flex items-center gap-3 p-5")}>{body}</div>
  );
}

function navLabel(k: SiteSection): string {
  return (
    {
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
    } as Record<SiteSection, string>
  )[k];
}

/** Sections with nothing in them yet (no products, no testimonials…) don't show. */
function hasContent(k: SiteSection, ctx: Ctx): boolean {
  const { c, page } = ctx;
  const s = page?.shop;
  switch (k) {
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
  }
}
