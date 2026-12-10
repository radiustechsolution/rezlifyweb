import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./boutique.css";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { chatHref, isOn, pageHref, slugHref, text } from "../anchor/helpers";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { MapBox } from "../shared/MapBox";
import { SiteMark } from "../shared/SiteMark";
import { Cta, Faq, Gallery, Heading, Photo, Reviews, Stats, Steps } from "../shared/blocks";
import { ShopGrid, StoreStrip } from "../shared/shop";
import { boutiqueVars } from "./theme";

// DM Serif Display, kept in the project (no Google Fonts at build).
const serif = localFont({
  src: [
    { path: "../../../app/fonts/dm-serif-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../app/fonts/dm-serif-display-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-dmserif",
  display: "swap",
});

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const pad = "pt-16 md:pt-28";

/** Boutique: an editorial store website, for fashion, shoes, bags and gifts. Draws one page of a published site. */
export function Boutique({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root bq-root", serif.variable, still && "an-still")} style={boutiqueVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <StoreStrip site={site} />
        <div className="an-wrap">
          <Header site={site} page={page} />
          {lookup ? (
            <OrderLookup site={site.name} enabled={!site.basePath} />
          ) : product ? (
            <ProductPage site={site} product={product} />
          ) : (
            page.sections.map((section, i) => <Section key={section.id} section={section} site={site} first={i === 0} pageKey={page.key} />)
          )}
        </div>
        <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- header --------------------------------- */

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  return (
    <header className="sticky top-0 z-30 border-b pb-3 pt-3 md:pb-4 md:pt-5" style={{ ...lineBorder, background: "var(--an-bg)" }}>
      <div className="flex items-center justify-between gap-3 md:grid md:grid-cols-[1fr_auto_1fr]">
        <nav aria-label="Pages" className="bq-caps hidden flex-wrap gap-x-6 gap-y-1 md:flex">
          {menu.slice(0, 4).map((p) => (
            <a key={p.key} href={slugHref(site, p.slug)} className="bq-link py-2 no-underline" style={p.key === page.key ? undefined : muted} aria-current={p.key === page.key ? "page" : undefined}>
              {p.title}
            </a>
          ))}
        </nav>
        <Link href={slugHref(site, "")} className="an-big flex items-center gap-2 text-2xl no-underline md:justify-center md:text-4xl">
          <SiteMark site={site}><span className="block size-2.5 rotate-45" style={{ background: "var(--an-act)" }} /></SiteMark>
        </Link>
        <div className="flex items-center justify-end gap-2">
          <BasketButton />
          <a href={pageHref(site, "shop", "#shop")} className="bq-btn bq-caps flex min-h-[42px] items-center whitespace-nowrap px-5 no-underline md:min-h-[46px]" style={accentBg}>
            Shop
          </a>
        </div>
      </div>
      {/* The pages on a phone: one scrolling line, so nothing is hidden behind a menu. */}
      <nav aria-label="Pages" className="bq-caps -mx-1 mt-3 flex gap-5 overflow-x-auto px-1 pb-1 md:hidden" style={{ scrollbarWidth: "none" }}>
        {menu.map((p) => (
          <a key={p.key} href={slugHref(site, p.slug)} className="shrink-0 py-1.5 no-underline" style={p.key === page.key ? undefined : muted} aria-current={p.key === page.key ? "page" : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
    </header>
  );
}

/* -------------------------------- sections -------------------------------- */

function Section({ section, site, first, pageKey }: { section: PublishedSection; site: PublishedSite; first: boolean; pageKey: string }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-6 md:pt-10" : pad}>
      {children}
    </section>
  );

  switch (section.type) {
    case "hero":
      return section.variant === "banner" ? wrap(<HeroBanner c={c} site={site} />) : wrap(<HeroSplit c={c} site={site} />);

    case "stats":
      return wrap(<Stats c={c} variant={section.variant} />);

    case "products": {
      const all = site.products ?? [];
      const limit = Math.max(1, Math.min(Number(c.count) || 8, 24));
      return wrap(
        <>
          <Heading title={text(c, "title", "The collection")} intro={text(c, "intro")} />
          <ShopGrid site={site} products={all} limit={limit} filters={pageKey === "shop"} />
          {all.length > limit && (
            <p className="mb-0 mt-8 text-center">
              <a href={pageHref(site, "shop", "#shop")} className="bq-btn bq-caps inline-flex min-h-12 items-center px-8 no-underline" style={accentBg}>See everything</a>
            </p>
          )}
        </>,
        "shop",
      );
    }

    case "about":
      return section.variant === "statement" ? wrap(<Statement c={c} />) : wrap(<AboutSplit c={c} />);

    case "steps":
      return wrap(<Steps c={c} variant={section.variant} badge="rounded-none" fallback="How ordering works" />);

    case "reviews":
      return wrap(<Reviews c={c} variant={section.variant} fallback="Kind words" />, "reviews");

    case "gallery":
      return wrap(<Gallery c={c} variant={section.variant} card="bq-card" label="our collection" fallback="Lookbook" />);

    case "faq":
      return wrap(<Faq c={c} variant={section.variant} fallback="Questions" />);

    case "contact":
      return wrap(<Find c={c} site={site} />, "contact");

    case "cta":
      return wrap(<Cta c={c} variant={section.variant} href={pageHref(site, "shop", "#shop")} fallbackTitle="Find something you love" fallbackLabel="Shop now" />);

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* --------------------------------- heroes --------------------------------- */

function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_1fr] md:gap-16">
      <div className="order-2 flex flex-col gap-5 md:order-1 md:gap-7">
        {text(c, "eyebrow") && <span className="bq-caps" style={muted}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(40px,6.2vw,84px)] leading-[.98]">{text(c, "headline", "Dress the life you want.")}</h1>
        <div className="bq-rule max-w-[360px]" style={muted} aria-hidden="true"><span className="block size-1.5 rotate-45" style={{ background: "var(--an-act)" }} /></div>
        <p className="m-0 max-w-[480px] text-base leading-[1.7] md:text-lg" style={muted}>{text(c, "intro")}</p>
        <div className="flex flex-wrap gap-3">
          <a href={pageHref(site, "shop", "#shop")} className="bq-btn bq-caps flex min-h-[54px] items-center px-8 no-underline md:min-h-[58px]" style={accentBg}>
            {text(c, "primaryLabel", "Shop now")}
          </a>
          <a href={pageHref(site, "delivery", "#how")} className="bq-btn bq-caps flex min-h-[54px] items-center border px-7 no-underline md:min-h-[58px]" style={lineBorder}>
            {text(c, "secondaryLabel", "How to order")}
          </a>
        </div>
      </div>
      <div className="order-1 md:order-2">
        <Photo src={c.photo} label="your best pieces" className="bq-frame aspect-[4/3] w-full md:aspect-[5/4]" />
      </div>
    </div>
  );
}

function HeroBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="an-bleed relative flex min-h-[380px] items-center justify-center overflow-hidden md:min-h-[480px]">
      <Photo src={c.photo} label="your best pieces" className="absolute inset-0 h-full w-full" quiet />
      <div className="absolute inset-0" style={{ background: "rgba(10,8,6,.42)" }} />
      <div className="relative flex max-w-[880px] flex-col items-center gap-5 px-6 text-center text-white md:gap-7">
        {text(c, "eyebrow") && <span className="bq-caps opacity-90">{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(44px,8vw,112px)] leading-[.98]">{text(c, "headline", "Dress the life you want.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.7] opacity-90 md:text-xl">{text(c, "intro")}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={pageHref(site, "shop", "#shop")} className="bq-btn bq-caps flex min-h-[54px] items-center bg-white px-8 text-[#15110E] no-underline">
            {text(c, "primaryLabel", "Shop now")}
          </a>
          <a href={pageHref(site, "delivery", "#how")} className="bq-btn bq-caps flex min-h-[54px] items-center border border-white/70 px-7 no-underline">
            {text(c, "secondaryLabel", "How to order")}
          </a>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- sections -------------------------------- */

function AboutSplit({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv grid items-center gap-8 md:grid-cols-[5fr_6fr] md:gap-16">
      <Photo src={c.photo} label="your shop" className="bq-frame aspect-[4/5] w-full" />
      <div className="flex flex-col gap-5">
        <span className="bq-caps" style={muted}>Our story</span>
        <h2 className="an-big m-0 text-[clamp(32px,5vw,60px)] leading-[1.02]">{text(c, "title", "Our story")}</h2>
        <p className="m-0 whitespace-pre-line text-base leading-[1.8] md:text-lg" style={muted}>{text(c, "text")}</p>
      </div>
    </div>
  );
}

function Statement({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv mx-auto max-w-[1000px] text-center">
      <div className="bq-rule mb-6" style={muted} aria-hidden="true"><span className="block size-1.5 rotate-45" style={{ background: "var(--an-act)" }} /></div>
      <p className="an-big m-0 text-[26px] leading-[1.18] md:text-[clamp(28px,4.4vw,54px)]">
        {text(c, "before")}
        {text(c, "highlight") && <em className="italic" style={{ color: "var(--an-act)" }}>{text(c, "highlight")}</em>}
        {text(c, "after")}
      </p>
    </div>
  );
}

function Find({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Opening times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  const reach = wa ?? (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : email ? `mailto:${email}` : null);

  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className="flex flex-col gap-6">
        <h2 className="an-big an-rv m-0 text-[clamp(34px,5.5vw,64px)] leading-[1.02]">{text(c, "title", "Visit or message us")}</h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3.5 text-[15px]" style={lineBorder}>
              <span className="bq-caps" style={muted}>{label}</span>
              <strong className="text-right font-semibold">{value}</strong>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
            <a href={chatHref(site)} className="bq-btn bq-caps flex min-h-14 items-center justify-center no-underline" style={accentBg}>{text(c, "buttonLabel", "Chat on Rezlify")}</a>
            {reach && <a href={reach} target={wa ? "_blank" : undefined} rel="noopener noreferrer" className="bq-btn bq-caps flex min-h-12 items-center justify-center border no-underline" style={lineBorder}>{wa ? "Or WhatsApp" : phone ? "Or call us" : "Or email us"}</a>}
            {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
          </div>
      </div>
      <MapBox address={address} className="" height="clamp(260px, 42vw, 520px)" />
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <footer className="mt-16 border-t pt-10 md:mt-28 md:pt-14" style={lineBorder}>
      <div className="an-wrap flex flex-col items-center gap-6 text-center">
        <span className="an-big flex items-center gap-2 text-3xl md:text-5xl"><SiteMark site={site}><span className="block size-2.5 rotate-45" style={{ background: "var(--an-act)" }} /></SiteMark></span>
        {site.tagline && <p className="m-0 max-w-[420px] text-[15px] leading-[1.7]" style={muted}>{site.tagline}</p>}
        <nav aria-label="Footer" className="bq-caps flex flex-wrap justify-center gap-x-7 gap-y-2">
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="bq-link py-1.5 no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="bq-link py-1.5 no-underline">Check an order</a>}
        </nav>
        {site.social.length > 0 && (
          <div className="bq-caps flex flex-wrap justify-center gap-x-6 gap-y-2" style={muted}>
            {site.social.map((s) => <a key={s.platform} href={s.url} className="bq-link py-1.5 no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
          </div>
        )}
        {(phone || email) && (
          <p className="m-0 flex flex-wrap justify-center gap-x-6 gap-y-1 text-[15px]" style={muted}>
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
            {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
          </p>
        )}
      </div>
      <div className="an-wrap mt-10 flex justify-between border-t pb-8 pt-6 text-[13px]" style={{ ...lineBorder, ...muted }}>
        <span>© {site.title}</span>
        <a href="https://rezlify.com" className="no-underline">Website by Rezlify</a>
      </div>
    </footer>
  );
}
