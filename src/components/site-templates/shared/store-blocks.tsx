"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { items, linkFor, safeUrl, shopLink, text, categoryHref, money, productsFor } from "../anchor/helpers";
import { Heading, Photo } from "./blocks";
import { BrandLooks } from "./BrandLooks";
import { SiteButton } from "./btn";
import { bandEdge } from "./band";

/**
 * The sections only online shops have, drawn the same way in every shop design (they take their colours
 * from the --an-* variables): shop by category, promo banners, a flash sale with a countdown, and a brands strip.
 */

type Content = Record<string, unknown>;

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

/** The shop's address without its #shop anchor, so ?cat=… can be added. */
const shopBase = (site: PublishedSite) => shopLink(site).replace(/#shop$/, "");

/* ------------------------------ shop by category ------------------------------ */

export function Categories({ c, site, variant }: { c: Content; site: PublishedSite; variant?: string }) {
  const tiles = items<{ name?: string; text?: string; photo?: string }>(c).filter((t) => t.name);
  if (tiles.length === 0) return null;

  // Tall: tall rounded pictures with the name on them.
  if (variant === "tall") {
    return (
      <div>
        <Heading title={text(c, "title", "Shop by category")} intro={text(c, "intro")} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {tiles.map((t, i) => (
            <a key={i} href={categoryHref(site, t.name ?? "")} className="an-rv group relative block overflow-hidden rounded-[22px] no-underline md:rounded-[30px]">
              <Photo src={t.photo} label={t.name ?? "category"} className="aspect-[3/4] w-full [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]" />
              <div className="absolute inset-x-0 bottom-0 p-3.5 text-white md:p-5" style={{ background: "linear-gradient(180deg, transparent, rgba(0,0,0,.62))" }}>
                <div className="an-big text-[19px] leading-[1.1] md:text-[26px]">{t.name}</div>
                {t.text && <div className="mt-0.5 text-[12px] opacity-85 md:text-[13px]">{t.text}</div>}
              </div>
            </a>
          ))}
        </div>
      </div>
    );
  }

  // Round: small round pictures in a row, for shops with many categories.
  if (variant === "round") {
    return (
      <div>
        <Heading title={text(c, "title", "Shop by category")} intro={text(c, "intro")} />
        <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 md:grid-cols-6 md:gap-x-5">
          {tiles.map((t, i) => (
            <a key={i} href={categoryHref(site, t.name ?? "")} className="an-rv group flex flex-col items-center gap-2.5 text-center no-underline">
              <Photo src={t.photo} label={t.name ?? "category"} className="aspect-square w-full max-w-[132px] rounded-full border transition-transform duration-300 group-hover:scale-[1.05]" />
              <span className="text-[15px] font-bold leading-tight">{t.name}</span>
              {t.text && <span className="-mt-1.5 text-[12px]" style={muted}>{t.text}</span>}
            </a>
          ))}
        </div>
      </div>
    );
  }
  const cols = tiles.length <= 3 ? "md:grid-cols-3" : tiles.length === 4 ? "md:grid-cols-4" : tiles.length === 5 ? "md:grid-cols-5" : "md:grid-cols-6";

  return (
    <div>
      <Heading title={text(c, "title", "Shop by category")} intro={text(c, "intro")} />
      <div className={cn("grid grid-cols-2 gap-3 md:gap-5", cols)}>
        {tiles.map((t, i) => (
          <a key={i} href={categoryHref(site, t.name ?? "")} className="an-rv group block overflow-hidden rounded-[16px] border no-underline transition-shadow hover:shadow-[var(--an-shadow)] md:rounded-[22px]" style={{ ...lineBorder, background: "var(--an-card)" }}>
            <Photo src={t.photo} label={t.name ?? "category"} className="aspect-[4/3] w-full" />
            <div className="p-3 md:p-4">
              <div className="an-big text-[17px] leading-[1.15] md:text-[22px]">{t.name}</div>
              {t.text && <div className="mt-0.5 text-[13px]" style={muted}>{t.text}</div>}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- promo banners ------------------------------- */

type Banner = { title?: string; text?: string; label?: string; link?: string; photo?: string; btnIcon?: string; btnStyle?: string };

export function Promos({ c, site, variant }: { c: Content; site: PublishedSite; variant?: string }) {
  const banners = items<Banner>(c).filter((b) => b.title);
  if (banners.length === 0) return null;
  if (variant === "photo") return <PromoPhotos banners={banners} site={site} />;
  if (variant === "wide") return <PromoWide banners={banners} site={site} edge={bandEdge(c)} />;

  return (
    <div className={cn("grid gap-3 md:gap-5", banners.length > 1 && "md:grid-cols-2")}>
      {banners.map((b, i) => {
        const solid = i % 2 === 1;
        return (
          <div key={i} className="an-rv relative flex min-h-[200px] items-stretch overflow-hidden rounded-[18px] md:min-h-[260px] md:rounded-[26px]" style={solid ? accentBg : { background: "var(--an-card2)", color: "var(--an-tx)" }}>
            <div className="relative z-[1] flex max-w-[62%] flex-col items-start justify-center gap-2.5 p-5 md:gap-3.5 md:p-9">
              <h3 className="an-big m-0 text-[clamp(22px,3.2vw,40px)] leading-[1.05]">{b.title}</h3>
              {b.text && <p className="m-0 text-[14px] leading-[1.5] opacity-85 md:text-base">{b.text}</p>}
              <SiteButton site={site} c={b as Record<string, unknown>} labelKey="label" fallbackLabel="Shop now" fallbackHref={linkFor(site, b.link)} className="mt-1 min-h-11 rounded-full px-5 text-sm font-bold" filled={solid ? { background: "var(--an-bg)", color: "var(--an-tx)" } : accentBg} outline={{ borderColor: "currentColor" }} />
            </div>
            {safeUrl(b.photo) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={safeUrl(b.photo) as string} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-[46%] object-cover" />
            ) : (
              <div className="an-ph absolute inset-y-0 right-0 w-[40%] opacity-60" aria-hidden="true" />
            )}
          </div>
        );
      })}
    </div>
  );
}

const lightButton = { background: "#fff", color: "#1c1b19" } as const;

/** Tall photo cards with the words laid over the bottom of the picture, up to three across. */
function PromoPhotos({ banners, site }: { banners: Banner[]; site: PublishedSite }) {
  return (
    <div className={cn("grid gap-3 md:gap-5", banners.length === 2 ? "md:grid-cols-2" : banners.length > 2 && "md:grid-cols-3")}>
      {banners.map((b, i) => (
        <div key={i} className="an-rv relative flex aspect-[4/5] items-end overflow-hidden rounded-[18px] md:aspect-[3/4] md:rounded-[26px]" style={{ background: "var(--an-card2)", color: "#fff" }}>
          {safeUrl(b.photo) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={safeUrl(b.photo) as string} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="an-ph absolute inset-0" aria-hidden="true" />
          )}
          <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(14,14,12,.78) 0%, rgba(14,14,12,.25) 45%, rgba(14,14,12,0) 70%)" }} />
          <div className="relative z-[1] flex w-full flex-col items-start gap-2 p-5 md:gap-3 md:p-7">
            <h3 className="an-big m-0 text-[clamp(22px,2.6vw,34px)] leading-[1.05]">{b.title}</h3>
            {b.text && <p className="m-0 text-[14px] leading-[1.45] opacity-90">{b.text}</p>}
            <SiteButton site={site} c={b as Record<string, unknown>} labelKey="label" fallbackLabel="Shop now" fallbackHref={linkFor(site, b.link)} className="mt-1 min-h-11 rounded-full px-5 text-sm font-bold" filled={lightButton} outline={{ borderColor: "currentColor" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Full-width banners, one under another. The picture switches sides, and every second one is dark. */
function PromoWide({ banners, site, edge }: { banners: Banner[]; site: PublishedSite; edge?: boolean }) {
  return (
    <div className={cn("flex flex-col", edge ? "an-bleed" : "gap-3 md:gap-5")}>
      {banners.map((b, i) => {
        const solid = i % 2 === 1;
        const style = solid ? accentBg : { background: "var(--an-card2)", color: "var(--an-tx)" };
        const words = (
          <div className={cn("flex flex-col items-start justify-center gap-3 md:gap-4", edge ? "md:py-4" : "p-6 md:p-12", solid && "md:order-2")}>
            <h3 className="an-big m-0 text-[clamp(26px,4vw,52px)] leading-[1.04]">{b.title}</h3>
            {b.text && <p className="m-0 max-w-[460px] text-[15px] leading-[1.55] opacity-85 md:text-lg">{b.text}</p>}
            <SiteButton site={site} c={b as Record<string, unknown>} labelKey="label" fallbackLabel="Shop now" fallbackHref={linkFor(site, b.link)} className="mt-1 min-h-12 rounded-full px-6 font-bold" filled={solid ? { background: "var(--an-bg)", color: "var(--an-tx)" } : accentBg} outline={{ borderColor: "currentColor" }} />
          </div>
        );
        const picture = (
          <div className={cn("relative", edge ? "aspect-[4/3] overflow-hidden rounded-[18px] md:rounded-[26px]" : "min-h-[200px]")}>
            {safeUrl(b.photo) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={safeUrl(b.photo) as string} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="an-ph absolute inset-0 opacity-60" aria-hidden="true" />
            )}
          </div>
        );
        return edge ? (
          <div key={i} className="an-rv" style={style}>
            <div className="mx-auto grid w-full max-w-[1232px] gap-6 px-3 py-8 md:grid-cols-2 md:items-center md:gap-12 md:px-6 md:py-12">{words}{picture}</div>
          </div>
        ) : (
          <div key={i} className="an-rv grid overflow-hidden rounded-[18px] md:min-h-[300px] md:grid-cols-2 md:rounded-[26px]" style={style}>{words}{picture}</div>
        );
      })}
    </div>
  );
}

/* ------------------------------- flash sale ------------------------------- */

/** The time the owner typed is Lagos time (West Africa Time, UTC+1), whatever the visitor's clock says. */
function endOf(value: string): number | null {
  const m = value.trim().match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?$/);
  if (!m) return null;
  const t = new Date(`${m[1]}T${m[2]}:00+01:00`).getTime();
  return Number.isFinite(t) ? t : null;
}

export function FlashSale({ c, site, variant, id }: { c: Content; site: PublishedSite; variant?: string; id?: number | string }) {
  const dark = variant === "dark";
  // A sale tied to one product (picked in the editor) shows that product and opens it; older ones keep their typed words.
  const tied = (c.filter as { by?: unknown } | undefined)?.by === "picked";
  const product = tied ? (productsFor(site, c, id).list[0] ?? null) : null;
  const gone = tied && (!product || !product.inStock);
  const end = endOf(text(c, "endsAt"));
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (end === null) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [end]);

  const left = end === null || now === null ? null : Math.max(0, end - now);
  const over = left === 0;
  // Once the sale is over visitors no longer see it; the owner still sees it (with a note) while editing.
  if ((over || gone) && !site.basePath) return null;

  const parts = left === null ? null : [["Days", Math.floor(left / 86400000)], ["Hours", Math.floor(left / 3600000) % 24], ["Mins", Math.floor(left / 60000) % 60], ["Secs", Math.floor(left / 1000) % 60]] as const;

  const photo = product ? product.photos[0]?.url : c.photo;
  const href = product ? `${site.basePath ?? ""}/shop/${product.slug}` : shopLink(site);
  const title = text(c, "title", "Flash sale!");
  const slim = variant === "slim";
  const over_photo = variant === "photo";
  // Words on a picture, or on the dark band, are light; on the light band they follow the theme.
  const light = dark || over_photo;
  const soft = light ? { opacity: 0.75 } : muted;

  const saving = product?.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const price = product ? (
    <p className={cn("m-0 flex flex-wrap items-baseline gap-x-3", slim ? "text-[15px] font-bold" : "text-lg font-bold md:text-2xl")}>
      {money(product.price)}
      {saving > 0 && product.compareAtPrice && (
        <>
          <s className="text-[14px] font-normal" style={light ? { opacity: 0.65 } : muted}>{money(product.compareAtPrice)}</s>
          <span className="rounded-full px-2.5 py-0.5 text-[12px] font-bold" style={light ? { background: "#fff", color: "#1c1b19" } : accentBg}>-{saving}%</span>
        </>
      )}
    </p>
  ) : null;

  const box = light ? { background: over_photo ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.1)" } : { background: "var(--an-card)" };
  const timer = end !== null && (
    <div className={cn("flex", slim ? "gap-1.5" : "gap-2 md:gap-3")} role="timer" aria-label="Time left in the sale">
      {(parts ?? [["Days", "--"], ["Hours", "--"], ["Mins", "--"], ["Secs", "--"]] as const).map(([name, n]) => (
        <div key={name} className={cn("flex flex-col items-center rounded-[12px]", slim ? "min-w-[40px] px-1 py-1.5" : "min-w-[58px] px-2 py-2 md:min-w-[76px] md:py-3")} style={box}>
          <span className={cn("an-big leading-none tabular-nums", slim ? "text-[16px]" : "text-[24px] md:text-[36px]")}>{typeof n === "number" ? String(n).padStart(2, "0") : n}</span>
          <span className={cn("mt-1", slim ? "text-[10px]" : "text-[11px] md:text-[12px]")} style={light ? { opacity: 0.7 } : muted}>{slim ? name.slice(0, 1) : name}</span>
        </div>
      ))}
    </div>
  );

  const notes = (
    <>
      {gone && <p className="m-0 text-[13px] font-semibold" style={light ? undefined : { color: "var(--an-act)" }}>{product ? "This product is sold out" : "No product is chosen, or it is hidden"}. Visitors no longer see this section.</p>}
      {over && <p className="m-0 text-[13px] font-semibold" style={light ? undefined : { color: "var(--an-act)" }}>This sale has ended. Visitors no longer see this section.</p>}
    </>
  );

  const words = product ? (
    <div className="flex flex-col gap-1">
      <p className={cn("m-0 font-semibold leading-[1.4]", slim ? "text-[15px]" : "text-base md:text-xl")}>{product.name}</p>
      {price}
    </div>
  ) : !tied && text(c, "text") ? <p className="m-0 text-base leading-[1.55] md:text-lg" style={soft}>{text(c, "text")}</p> : null;

  const button = (
    <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Shop the sale" fallbackHref={href} className={cn("min-h-12 rounded-full font-bold", slim ? "min-h-10 px-5 text-sm" : "px-6")} filled={light ? { background: "#fff", color: "#1c1b19" } : accentBg} outline={light ? { borderColor: "rgba(255,255,255,.7)" } : { borderColor: "var(--an-btn)" }} />
  );

  const edge = bandEdge(c);
  const shell = (o: { box: string; inner?: string; outer?: string; lay: string; pad?: string; style: CSSProperties; layer?: ReactNode }, kids: ReactNode) =>
    edge ? (
      <div className={cn("an-rv an-bleed relative overflow-hidden", o.outer)} style={o.style}>
        {o.layer}
        <div className={cn("relative z-[1] mx-auto w-full max-w-[1232px] px-3 md:px-6", o.pad ?? "py-8 md:py-14", o.lay)}>{kids}</div>
      </div>
    ) : (
      <div className={cn("an-rv", o.box)} style={o.style}>
        {o.layer}
        {o.inner ? <div className={o.inner}>{kids}</div> : kids}
      </div>
    );

  if (slim) {
    return shell(
      { box: "flex flex-wrap items-center gap-3 rounded-[18px] p-3 md:gap-5 md:p-4", lay: "flex flex-wrap items-center gap-3 md:gap-5", pad: "py-3 md:py-4", style: { background: "var(--an-card2)" } },
      <>
        <Photo src={photo} label="the sale" className="size-14 shrink-0 rounded-[12px] md:size-16" quiet />
        <div className="min-w-[160px] flex-1">
          <span className="text-[11px] font-bold uppercase tracking-[.1em]" style={{ color: "var(--an-act)" }}>{title}</span>
          {words}
          {notes}
        </div>
        {timer}
        {button}
      </>,
    );
  }

  if (over_photo) {
    return shell(
      {
        box: "relative flex min-h-[300px] items-end overflow-hidden rounded-[20px] md:min-h-[440px] md:rounded-[30px]",
        inner: "relative z-[1] flex w-full flex-wrap items-end justify-between gap-5 p-5 md:p-10",
        outer: "flex min-h-[300px] items-end md:min-h-[440px]",
        lay: "flex flex-wrap items-end justify-between gap-5",
        pad: "py-8 md:py-10",
        style: { background: "var(--hm-ink)", color: "#fff" },
        layer: (
          <>
            <Photo src={photo} label="the sale" className="absolute inset-0 h-full w-full" quiet />
            <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(14,14,12,.85) 0%, rgba(14,14,12,.3) 55%, rgba(14,14,12,.05) 100%)" }} />
          </>
        ),
      },
      <>
        <div className="flex flex-col items-start gap-3 md:gap-4">
          <h2 className="an-big m-0 text-[clamp(30px,5vw,56px)] leading-[1.04]">{title}</h2>
          {words}
          {notes}
          {button}
        </div>
        {timer}
      </>,
    );
  }

  return shell(
    {
      box: "grid items-center gap-5 overflow-hidden rounded-[20px] p-5 md:grid-cols-[1.2fr_1fr] md:gap-10 md:rounded-[30px] md:p-10",
      lay: "grid items-center gap-5 md:grid-cols-[1.2fr_1fr] md:gap-10",
      style: dark ? { background: "var(--hm-ink)", color: "var(--hm-ink-tx)" } : { background: "var(--an-card2)" },
    },
    <>
      <div className="flex flex-col items-start gap-3 md:gap-4">
        <h2 className="an-big m-0 text-[clamp(30px,5vw,56px)] leading-[1.04]">{title}</h2>
        {words}
        {timer}
        {notes}
        {button}
      </div>
      <Photo src={photo} label="the sale" className="aspect-[4/3] w-full rounded-[16px] md:rounded-[22px]" quiet />
    </>,
  );
}

/* ------------------------------- brands strip ------------------------------ */

export function Brands({ c, look }: { c: Content; look?: string }) {
  const brands = items<{ name?: string; photo?: string }>(c).filter((b) => b.name || safeUrl(b.photo));
  if (brands.length === 0) return null;
  if (look === "strip" || look === "moving" || look === "beside") return <BrandLooks c={c} brands={brands} look={look} />;

  return (
    <div>
      <Heading title={text(c, "title", "Brands we sell")} intro={text(c, "intro")} />
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 md:grid-cols-6 md:gap-4">
        {brands.map((b, i) => (
          <li key={i} className="an-rv flex h-[72px] items-center justify-center rounded-[14px] border px-4 md:h-[88px]" style={{ ...lineBorder, background: "var(--an-card)" }}>
            {safeUrl(b.photo) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={safeUrl(b.photo) as string} alt={b.name ?? ""} loading="lazy" className="max-h-[40px] max-w-full object-contain md:max-h-[48px]" />
            ) : (
              <span className="an-big text-[17px]">{b.name}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
