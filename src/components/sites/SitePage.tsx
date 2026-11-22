"use client";

/* eslint-disable @next/next/no-img-element -- photos come from several hosts and must work on any domain */

import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/format";
import type { ShopPage } from "@/lib/server/shops";
import type { SitePublic, SiteContent, SiteSection, SocialKey } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * A business webpage: the owner's settings (colours, layout, texts, sections, contact) around what the
 * business already has on Rezlify. Buying, booking and chatting go back to Rezlify, so payments stay protected.
 * Used for the public page (name.rezlify.com) and the builder's live preview.
 */

type Props = {
  content: SiteContent;
  site: Pick<SitePublic, "shop">;
  page: ShopPage | null;
  /** Where Rezlify links go: https://www.rezlify.com on the live site. */
  rezlify: string;
  /** The builder's preview: a narrow phone frame. */
  compact?: boolean;
};

const icons: Record<SocialKey | "whatsapp" | "phone" | "mail" | "pin" | "clock" | "shield" | "star", string> = {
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
};

function Icon({ name, className = "h-4 w-4" }: { name: keyof typeof icons; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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
  return <img ref={ref} src={src} alt={alt} className={className} onError={() => setFailed(true)} referrerPolicy="no-referrer" />;
}

const waLink = (n: string) => `https://wa.me/234${n.replace(/^0/, "")}`;

export function SitePage({ content: c, site, page, rezlify, compact = false }: Props) {
  const shop = page?.shop ?? null;
  const dark = c.theme.mode === "dark";
  const accent = c.theme.accent ?? "#0B6B45";
  const name = shop?.name ?? site.shop.name;
  const headline = c.headline?.trim() || name;
  const trade = shop?.artisan?.trade?.name ?? null;
  const place = [shop?.city, shop?.state].filter(Boolean).join(", ") || site.shop.place;
  const shopUrl = `${rezlify}/shops/${site.shop.slug}`;
  const on = c.sections.filter((s) => s.on && hasContent(s.key, page, c)).map((s) => s.key);
  const offersServices = Boolean(shop?.artisan);
  const logo = site.shop.logoUrl ?? shop?.profilePhotoUrl ?? null;

  const primary = c.contact.whatsapp
    ? { href: waLink(c.contact.whatsapp), label: "Chat on WhatsApp", icon: "whatsapp" as const }
    : offersServices
      ? { href: `${shopUrl}/book`, label: "Book me", icon: "shield" as const }
      : { href: shopUrl, label: "Shop on Rezlify", icon: "shield" as const };
  const secondary = offersServices ? { href: `${shopUrl}/book`, label: "Book on Rezlify" } : { href: shopUrl, label: "See all products" };

  const wrap = compact ? "px-4" : "mx-auto max-w-5xl px-5 sm:px-8";

  return (
    <div
      style={{ ["--site-accent" as string]: accent }}
      className={cn("min-h-full font-sans antialiased", dark ? "bg-[#0F1413] text-white" : "bg-white text-[#141917]")}
    >
      {/* Top bar */}
      <header className={cn("sticky top-0 z-20 border-b backdrop-blur", dark ? "border-white/10 bg-[#0F1413]/85" : "border-black/5 bg-white/85")}>
        <div className={cn(wrap, "flex h-14 items-center gap-3")}>
          {logo ? <Img src={logo} className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--site-accent)] text-sm font-bold text-white">{name.charAt(0)}</span>}
          <span className="truncate font-bold">{name}</span>
          {!compact ? (
            <nav className="ml-auto hidden items-center gap-5 text-sm md:flex">
              {on.filter((k) => k !== "about").map((k) => (
                <a key={k} href={`#${k}`} className={dark ? "text-white/70 hover:text-white" : "text-black/60 hover:text-black"}>
                  {navLabel(k)}
                </a>
              ))}
            </nav>
          ) : null}
          <a href={primary.href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--site-accent)] px-4 text-[13px] font-semibold text-white", compact ? "ml-auto" : "md:ml-0 ml-auto")}>
            {c.contact.whatsapp ? <Icon name="whatsapp" /> : null}
            {c.contact.whatsapp ? "WhatsApp" : primary.label}
          </a>
        </div>
      </header>

      <Hero c={c} dark={dark} compact={compact} wrap={wrap} headline={headline} name={name} trade={trade} place={place} primary={primary} secondary={secondary} verified={site.shop.isVerified} />

      {on.map((key) => (
        <section key={key} id={key} className={cn("scroll-mt-16 py-12 sm:py-16", key === "reviews" || key === "services" ? (dark ? "bg-white/[0.03]" : "bg-black/[0.02]") : "")}>
          <div className={wrap}>
            <SectionBody k={key} c={c} page={page} dark={dark} compact={compact} rezlify={rezlify} shopUrl={shopUrl} address={site.shop.address} place={place} />
          </div>
        </section>
      ))}

      <footer className={cn("border-t py-8 text-sm", dark ? "border-white/10 text-white/60" : "border-black/5 text-black/55")}>
        <div className={cn(wrap, "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between")}>
          <span>© {new Date().getFullYear()} {name}</span>
          <a href={shopUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
            <Icon name="shield" className="h-4 w-4 text-[var(--site-accent)]" />
            {site.shop.isVerified ? "Verified on Rezlify" : "On Rezlify"} · pay safely through Rezlify
          </a>
        </div>
      </footer>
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
}: {
  c: SiteContent;
  dark: boolean;
  compact: boolean;
  wrap: string;
  headline: string;
  name: string;
  trade: string | null;
  place: string;
  primary: { href: string; label: string; icon: "whatsapp" | "shield" };
  secondary: { href: string; label: string };
  verified: boolean;
}) {
  const sub = [trade, place].filter(Boolean).join(" · ");
  const buttons = (light: boolean) => (
    <div className={cn("mt-6 flex flex-wrap gap-2.5", c.theme.layout === "minimal" && "justify-center")}>
      <a href={primary.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--site-accent)] px-5 text-sm font-semibold text-white shadow-sm">
        <Icon name={primary.icon} />
        {primary.label}
      </a>
      <a
        href={secondary.href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn("inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold ring-1", light ? "text-white ring-white/40 hover:bg-white/10" : dark ? "ring-white/20 hover:bg-white/5" : "ring-black/15 hover:bg-black/[0.03]")}
      >
        {secondary.label}
      </a>
    </div>
  );
  const badge = verified ? (
    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", dark || c.theme.layout === "bold" ? "bg-white/10 text-white" : "bg-[color-mix(in_srgb,var(--site-accent)_10%,white)] text-[var(--site-accent)]")}>
      <Icon name="shield" className="h-3.5 w-3.5" />
      Verified on Rezlify
    </span>
  ) : null;

  if (c.theme.layout === "bold") {
    return (
      <div className={cn("relative isolate overflow-hidden", compact ? "min-h-[360px]" : "min-h-[520px]")}>
        {c.heroPhotoUrl ? <Img src={c.heroPhotoUrl} className="absolute inset-0 -z-10 h-full w-full object-cover" /> : <span className="absolute inset-0 -z-10 bg-[var(--site-accent)]" />}
        <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/45 to-black/20" />
        <div className={cn(wrap, "flex h-full flex-col justify-end py-12 text-white", compact ? "min-h-[360px]" : "min-h-[520px] sm:py-16")}>
          {badge}
          <h1 className={cn("mt-4 max-w-3xl font-extrabold leading-[1.05] tracking-[-0.03em]", compact ? "text-3xl" : "text-4xl sm:text-6xl")}>{headline}</h1>
          {sub ? <p className="mt-3 text-white/80">{sub}</p> : null}
          {buttons(true)}
        </div>
      </div>
    );
  }

  if (c.theme.layout === "minimal") {
    return (
      <div className={cn(wrap, "py-16 text-center sm:py-24")}>
        <div className="flex justify-center">{badge}</div>
        <h1 className={cn("mx-auto mt-5 max-w-3xl font-extrabold leading-[1.08] tracking-[-0.03em]", compact ? "text-3xl" : "text-4xl sm:text-5xl")}>{headline}</h1>
        {headline !== name ? <p className={cn("mt-3 font-semibold", dark ? "text-white/70" : "text-black/60")}>{name}</p> : null}
        {sub ? <p className={cn("mt-1", dark ? "text-white/60" : "text-black/50")}>{sub}</p> : null}
        <span className="mx-auto mt-6 block h-1 w-12 rounded-full bg-[var(--site-accent)]" />
        {buttons(false)}
      </div>
    );
  }

  // classic: words on one side, the photo on the other
  return (
    <div className={cn(wrap, "grid items-center gap-8 py-12", compact ? "" : "sm:py-20 md:grid-cols-[1.1fr_1fr]")}>
      <div>
        {badge}
        <h1 className={cn("mt-4 font-extrabold leading-[1.06] tracking-[-0.03em]", compact ? "text-3xl" : "text-4xl sm:text-5xl")}>{headline}</h1>
        {headline !== name ? <p className={cn("mt-3 font-semibold", dark ? "text-white/75" : "text-black/65")}>{name}</p> : null}
        {sub ? <p className={cn("mt-1", dark ? "text-white/60" : "text-black/50")}>{sub}</p> : null}
        {buttons(false)}
      </div>
      {c.heroPhotoUrl ? <Img src={c.heroPhotoUrl} className={cn("w-full rounded-[28px] object-cover shadow-xl", compact ? "aspect-[4/3]" : "aspect-[4/3] md:aspect-square")} /> : null}
    </div>
  );
}

function SectionTitle({ children, dark, kicker }: { children: React.ReactNode; dark: boolean; kicker?: string }) {
  return (
    <div className="mb-6">
      {kicker ? <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--site-accent)]">{kicker}</p> : null}
      <h2 className={cn("mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl", dark ? "text-white" : "text-[#141917]")}>{children}</h2>
    </div>
  );
}

function SectionBody({
  k,
  c,
  page,
  dark,
  compact,
  rezlify,
  shopUrl,
  address,
  place,
}: {
  k: SiteSection;
  c: SiteContent;
  page: ShopPage | null;
  dark: boolean;
  compact: boolean;
  rezlify: string;
  shopUrl: string;
  address: string | null;
  place: string;
}) {
  const shop = page?.shop;
  const muted = dark ? "text-white/65" : "text-black/60";
  const card = cn("rounded-2xl ring-1", dark ? "bg-white/[0.04] ring-white/10" : "bg-white ring-black/[0.07]");
  const grid = compact ? "grid gap-4" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

  switch (k) {
    case "about":
      return (
        <div className="max-w-3xl">
          <SectionTitle dark={dark} kicker="About">Who we are</SectionTitle>
          <p className={cn("whitespace-pre-line text-[17px] leading-relaxed", muted)}>{c.about}</p>
        </div>
      );

    case "products":
      return (
        <>
          <SectionTitle dark={dark} kicker="Shop">Products</SectionTitle>
          <div className={compact ? "grid grid-cols-2 gap-3" : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"}>
            {(page?.listings ?? []).slice(0, 12).map((l) => (
              <a key={l.id} href={`${rezlify}/item/${l.slug}-${l.id}`} target="_blank" rel="noopener noreferrer" className={cn(card, "group overflow-hidden")}>
                <Img src={l.photo?.url} className="aspect-square w-full object-cover transition-transform group-hover:scale-[1.02]" />
                <span className="block p-3">
                  <span className="line-clamp-2 text-sm font-semibold">{l.title}</span>
                  <span className="mt-1 block text-sm font-bold text-[var(--site-accent)]">{formatNaira(l.price)}</span>
                  {l.canBuyNow ? <span className={cn("mt-1 block text-[11px]", muted)}>Buy now: payment protected</span> : null}
                </span>
              </a>
            ))}
          </div>
          {(page?.total ?? 0) > 12 ? (
            <a href={shopUrl} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 items-center rounded-full bg-[var(--site-accent)] px-5 text-sm font-semibold text-white">
              See all {page?.total} products
            </a>
          ) : null}
        </>
      );

    case "services": {
      const a = shop?.artisan;
      const trades = [a?.trade, ...(a?.extraTrades ?? [])].filter(Boolean) as { name: string }[];
      const modes: Record<string, string> = { home: "I come to you", walk_in: "Visit my workshop", drop_off: "Drop it off", online: "Online" };
      return (
        <>
          <SectionTitle dark={dark} kicker="Services">What we do</SectionTitle>
          <div className={grid}>
            {trades.map((t) => (
              <div key={t.name} className={cn(card, "p-5")}>
                <p className="text-lg font-bold">{t.name}</p>
                <p className={cn("mt-1 text-sm", muted)}>{(a?.modes ?? []).map((m) => modes[m] ?? m).join(" · ")}</p>
                {a?.yearsExperience ? <p className={cn("mt-1 text-sm", muted)}>{a.yearsExperience}+ years of experience</p> : null}
              </div>
            ))}
          </div>
          {shop?.ranking?.stars ? (
            <p className={cn("mt-5 inline-flex items-center gap-1.5 text-sm font-semibold", muted)}>
              <Icon name="star" className="h-4 w-4 text-[var(--site-accent)]" />
              {shop.ranking.stars} stars from completed jobs on Rezlify
            </p>
          ) : null}
          {shop?.awards?.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {shop.awards.slice(0, 4).map((w) => (
                <li key={`${w.title}${w.period}`} className="rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] px-3 py-1 text-xs font-semibold text-[var(--site-accent)]">
                  {w.title} · {w.period}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      );
    }

    case "packages":
      return (
        <>
          <SectionTitle dark={dark} kicker="Packages">Fixed-price offers</SectionTitle>
          <div className={grid}>
            {(shop?.packages ?? []).map((p) => (
              <div key={p.id} className={cn(card, "flex flex-col p-5")}>
                <p className="text-lg font-bold">{p.title}</p>
                <p className="mt-1 text-2xl font-extrabold text-[var(--site-accent)]">₦{p.price.toLocaleString("en-NG")}</p>
                <p className={cn("mt-2 text-sm", muted)}>{p.description}</p>
                <ul className={cn("mt-3 space-y-1 text-sm", muted)}>
                  {p.includes.slice(0, 5).map((i) => (
                    <li key={i}>✓ {i}</li>
                  ))}
                </ul>
                <p className={cn("mt-3 text-xs", muted)}>
                  Ready in {p.deliveryDays} day{p.deliveryDays === 1 ? "" : "s"} · {p.revisions} revision{p.revisions === 1 ? "" : "s"}
                </p>
                <a href={`${shopUrl}#packages`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-[var(--site-accent)] text-sm font-semibold text-white">
                  Order on Rezlify
                </a>
              </div>
            ))}
          </div>
        </>
      );

    case "portfolio":
      return (
        <>
          <SectionTitle dark={dark} kicker="Portfolio">Our work</SectionTitle>
          <div className={grid}>
            {(shop?.portfolio ?? []).map((p) => (
              <div key={p.id} className={cn(card, "overflow-hidden")}>
                <Img src={p.photos[0]?.url} className="aspect-[4/3] w-full object-cover" />
                <div className="p-4">
                  <p className="font-bold">{p.title}</p>
                  {p.description ? <p className={cn("mt-1 line-clamp-3 text-sm", muted)}>{p.description}</p> : null}
                  {p.verified ? <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--site-accent)]"><Icon name="shield" className="h-3.5 w-3.5" />Done through Rezlify</p> : null}
                </div>
              </div>
            ))}
          </div>
        </>
      );

    case "lawyer": {
      const l = shop?.lawyer;
      return (
        <>
          <SectionTitle dark={dark} kicker="Practice">Areas of practice</SectionTitle>
          <ul className="flex flex-wrap gap-2">
            {(l?.practiceAreas ?? []).map((a) => (
              <li key={a} className={cn(card, "px-4 py-2 text-sm font-semibold")}>{a}</li>
            ))}
          </ul>
          {l ? (
            <p className={cn("mt-5 text-sm", muted)}>
              Called to the Bar in {l.callYear} ({l.yearsAtBar} years) · NBA {l.nbaBranch} branch{l.languages.length ? ` · Speaks ${l.languages.join(", ")}` : ""}
            </p>
          ) : null}
        </>
      );
    }

    case "reviews": {
      const r = shop?.serviceReviews;
      const avg = r?.summary.average ?? shop?.owner.ratingAvg ?? 0;
      const count = r?.summary.count ?? shop?.owner.ratingCount ?? 0;
      return (
        <>
          <SectionTitle dark={dark} kicker="Reviews">What customers say</SectionTitle>
          <p className="flex items-center gap-2 text-lg font-bold">
            <span className="flex text-[var(--site-accent)]">
              {[1, 2, 3, 4, 5].map((i) => (
                <svg key={i} viewBox="0 0 24 24" className="h-5 w-5" fill={i <= Math.round(avg) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <path d={icons.star} />
                </svg>
              ))}
            </span>
            {avg.toFixed(1)} <span className={cn("text-sm font-medium", muted)}>from {count} review{count === 1 ? "" : "s"} on Rezlify</span>
          </p>
          {r?.latest?.length ? (
            <div className={cn("mt-6", grid)}>
              {r.latest.slice(0, 6).map((rv) => (
                <figure key={rv.id} className={cn(card, "p-5")}>
                  <p className="text-[var(--site-accent)]">{"★".repeat(rv.rating)}</p>
                  {rv.comment ? <blockquote className="mt-2 text-sm leading-relaxed">“{rv.comment}”</blockquote> : null}
                  <figcaption className={cn("mt-3 text-xs font-semibold", muted)}>{rv.reviewer.name}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}
        </>
      );
    }

    case "contact": {
      const socials = (Object.entries(c.socials) as [SocialKey, string | null][]).filter(([, v]) => v);
      const where = address ? `${address}${place ? `, ${place}` : ""}` : null;
      return (
        <>
          <SectionTitle dark={dark} kicker="Contact">Get in touch</SectionTitle>
          <div className={compact ? "grid gap-3" : "grid gap-4 sm:grid-cols-2"}>
            {c.contact.whatsapp ? <ContactRow icon="whatsapp" label="WhatsApp" value={c.contact.whatsapp} href={waLink(c.contact.whatsapp)} card={card} /> : null}
            {c.contact.phone ? <ContactRow icon="phone" label="Call" value={c.contact.phone} href={`tel:${c.contact.phone}`} card={card} /> : null}
            {c.contact.email ? <ContactRow icon="mail" label="Email" value={c.contact.email} href={`mailto:${c.contact.email}`} card={card} /> : null}
            {where ? <ContactRow icon="pin" label="Visit" value={where} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`} card={card} /> : null}
            {c.contact.hours ? <ContactRow icon="clock" label="Opening hours" value={c.contact.hours} card={card} /> : null}
          </div>
          {socials.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {socials.map(([key, url]) => (
                <a key={key} href={url!} target="_blank" rel="noopener noreferrer" aria-label={key} className={cn("flex h-11 w-11 items-center justify-center rounded-full ring-1", dark ? "ring-white/15 hover:bg-white/10" : "ring-black/10 hover:bg-black/[0.04]")}>
                  <Icon name={key} className="h-5 w-5" />
                </a>
              ))}
            </div>
          ) : null}
        </>
      );
    }
  }
}

function ContactRow({ icon, label, value, href, card }: { icon: keyof typeof icons; label: string; value: string; href?: string; card: string }) {
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--site-accent)_12%,transparent)] text-[var(--site-accent)]">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-wide opacity-60">{label}</span>
        <span className="block truncate font-semibold">{value}</span>
      </span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(card, "flex items-center gap-3 p-4 hover:opacity-90")}>
      {body}
    </a>
  ) : (
    <div className={cn(card, "flex items-center gap-3 p-4")}>{body}</div>
  );
}

function navLabel(k: SiteSection): string {
  return { about: "About", products: "Products", services: "Services", packages: "Packages", portfolio: "Work", lawyer: "Practice", reviews: "Reviews", contact: "Contact" }[k];
}

/** Hide sections with nothing in them yet (no products, no portfolio…). */
function hasContent(k: SiteSection, page: ShopPage | null, c: SiteContent): boolean {
  const s = page?.shop;
  switch (k) {
    case "about":
      return Boolean(c.about?.trim());
    case "products":
      return (page?.listings.length ?? 0) > 0;
    case "services":
      return Boolean(s?.artisan);
    case "packages":
      return (s?.packages?.length ?? 0) > 0;
    case "portfolio":
      return (s?.portfolio?.length ?? 0) > 0;
    case "lawyer":
      return Boolean(s?.lawyer);
    case "reviews":
      return (s?.serviceReviews?.summary.count ?? s?.owner.ratingCount ?? 0) > 0;
    case "contact":
      return true;
  }
}
