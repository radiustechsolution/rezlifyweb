import { MapBox } from "../shared/MapBox";
import { footerOf, FooterLinks } from "../shared/footer";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { ContactBand, SectionBand } from "../shared/band";
import { SiteMark } from "../shared/SiteMark";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { ext, navFor } from "../shared/navFor";
import { navLook } from "../hearth/navLook";
import { MobileMenu, type MobileStyle } from "../hearth/MobileMenu";
import { EdgeInner, heroEdge } from "../shared/hero-width";
import "../anchor/anchor.css";
import "./glow.css";
import { categoryHref, chatHref, isOn, items, linkFor, safeUrl, shopLink, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { HeroSlider } from "../shared/HeroSlider";
import { plainRows, slidesFrom } from "../shared/slides";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { Cta, Faq, Gallery, Heading, Photo, Reviews, Stats, Steps } from "../shared/blocks";
import { ShopGrid, StoreStrip } from "../shared/shop";
import { Brands, Categories, FlashSale, Promos } from "../shared/store-blocks";
import { glowVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** Glow: a soft, clean design for skincare and cosmetics shops. Draws one page of a published site. */
export function Glow({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root gl-root", still && "an-still")} style={glowVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <StoreStrip site={site} />
        <div className="an-wrap">
          <Header site={site} page={page} />
          {lookup ? (
            <OrderLookup site={site.name} enabled={!site.basePath} />
          ) : product ? (
            <ProductPage site={site} product={product} />
          ) : (
            page.sections.map((section, i) => <Section key={section.id} section={section} site={site} first={i === 0} />)
          )}
        </div>
        <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- header --------------------------------- */

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu));
  const menu = nav.links;
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const hasShop = (site.products?.length ?? 0) > 0;
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel={hasShop ? "Shop now" : "Chat on Rezlify"} fallbackHref={hasShop ? shopLink(site) : chatHref(site)} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel={hasShop ? "Shop now" : "Chat on Rezlify"} fallbackHref={hasShop ? shopLink(site) : chatHref(site)} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-flat", look.className)} {...look.attrs} style={look.style}>
    <header className="py-3 md:py-5">
      <div className="flex items-center justify-between gap-3">
        <a href={slugHref(site, "")} className="an-big flex items-center gap-2 text-2xl no-underline md:text-[26px]">
          <SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "var(--an-act)" }} /></SiteMark>
        </a>
        {menu.length > (nav.buttons ? 0 : 1) && (
          <nav aria-label="Pages" className="hidden items-center gap-1 text-[15px] font-semibold md:flex">
            {menu.map((p) => (
              <a key={p.key} href={p.href} {...ext(p)} className="flex min-h-11 items-center px-3.5 no-underline" style={p.current ? { color: "var(--an-act)" } : undefined} aria-current={p.current ? "page" : undefined}>
                {p.label}
              </a>
            ))}
          </nav>
        )}
        <div className="flex items-center justify-end gap-2">
          <BasketButton />
          <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
          <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
        </div>
      </div>
      {menu.length > (nav.buttons ? 0 : 1) && (
        <nav aria-label="Pages" className={`mt-2 flex gap-1 overflow-x-auto text-[15px] font-semibold md:hidden${mm !== "strip" ? " max-md:hidden" : ""}`} style={{ scrollbarWidth: "none" }}>
          {menu.map((p) => (
            <a key={p.key} href={p.href} {...ext(p)} className="flex min-h-11 shrink-0 items-center px-3.5 no-underline" style={p.current ? { color: "var(--an-act)", textDecoration: "underline", textUnderlineOffset: 6 } : undefined} aria-current={p.current ? "page" : undefined}>
              {p.label}
            </a>
          ))}
        </nav>
      )}
    </header>
    </div>
  );
}

/* --------------------------------- sections -------------------------------- */

const pad = "pt-12 md:pt-20";

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-2 md:pt-4" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  switch (section.type) {
    case "hero":
      return wrap(<Hero section={section} site={site} />);

    case "stats":
      return wrap(<Stats c={c} variant={section.variant} />);

    case "categories":
      return wrap(<Categories c={c} site={site} variant={section.variant} />);

    case "promos":
      return wrap(<Promos c={c} site={site} variant={section.variant} />);

    case "sale":
      return wrap(<FlashSale c={c} site={site} variant={section.variant} id={section.id} />);

    case "logos":
      return wrap(<Brands c={c} />);

    case "products": {
      const { list: all, all: isAll } = productsFor(site, c, section.id);
      const limit = Math.max(1, Math.min(Number(c.count) || 24, 60));
      const plain = section.variant === "plain";
      return wrap(
        <>
          <Heading title={text(c, "title", "Our favourites")} intro={text(c, "intro")} />
          {all.length === 0 ? (
            <p className="m-0 text-[15px]" style={muted}>Your products will show here.</p>
          ) : (
            <>
              <ShopGrid total={isAll && !hasSeeAll(c) ? site.productTotal : undefined} urlFilters={isAll} site={site} products={all} limit={limit} filters={!plain} cols="md:grid-cols-4" ratio="aspect-square" />
              <SeeAll site={site} c={c} />
            </>
          )}
        </>,
        "shop",
      );
    }

    case "about":
      return section.variant === "statement" ? wrap(<Statement c={c} />) : wrap(<AboutSplit c={c} />);

    case "steps":
      return wrap(<Steps c={c} variant={section.variant} badge="rounded-[12px]" fallback="How it works" />, "how");

    case "reviews":
      return wrap(<Reviews c={c} variant={section.variant} fallback="What our customers say" />, "reviews");

    case "gallery":
      return wrap(<Gallery c={c} variant={section.variant} card="gl-card" label="our products" fallback="Our work" />);

    case "faq":
      return wrap(<Faq c={c} variant={section.variant} fallback="Good to know" />);

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Find c={c} site={site} />}</ContactBand>, "contact");

    case "cta":
      return wrap(<Cta site={site} c={c} variant={section.variant} href={shopLink(site)} fallbackTitle="Ready to glow?" fallbackLabel="Shop now" />);

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* ---------------------------------- heroes --------------------------------- */

function Buttons({ c, site, center }: { c: Record<string, unknown>; site: PublishedSite; center?: boolean }) {
  return (
    <div className={cn("flex flex-wrap gap-2.5", center && "justify-center")}>
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Shop skincare" fallbackHref={shopLink(site)} className="min-h-[52px] rounded-full px-7 text-base font-bold md:min-h-[56px]" />
      <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Chat on Rezlify" fallbackHref={chatHref(site)} defaultLook="outline" arrow={false} className="min-h-[52px] rounded-full px-[26px] font-semibold md:min-h-[56px]" outline={{ borderColor: "currentColor" }} />
    </div>
  );
}

const eyebrow = (c: Record<string, unknown>, dark?: boolean) =>
  text(c, "eyebrow") ? <span className="text-xs font-bold uppercase tracking-[.14em]" style={{ color: dark ? "var(--gl-spark)" : "var(--an-act)" }}>{text(c, "eyebrow")}</span> : null;

const badge = (c: Record<string, unknown>, dark?: boolean) =>
  text(c, "badge") ? <span className="inline-flex items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-[13px] font-semibold" style={{ background: dark ? "rgba(255,255,255,.14)" : "var(--an-card)", borderColor: dark ? "rgba(255,255,255,.3)" : "var(--an-line)" }}><span className="block size-2 rounded-full" style={{ background: dark ? "var(--gl-spark)" : "var(--an-act)" }} />{text(c, "badge")}</span> : null;

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  switch (section.variant) {
    case "slider":
      return <HeroSlider slides={slidesFrom(c, site)} edge={heroEdge(c)} auto={isOn(section, "slides")} minHeight="clamp(400px, 52vw, 580px)" />;
    case "banner":
      return <HeroBanner c={c} site={site} />;
    case "spotlight":
      return <HeroSpotlight c={c} site={site} />;
    case "collection":
      return <HeroCollection c={c} site={site} />;
    case "ritual":
      return <HeroRitual c={c} site={site} />;
    default:
      return <HeroSplit c={c} site={site} />;
  }
}

/** A soft panel: the words on the left, one photo on the right. */
function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="grid items-center gap-8 rounded-[28px] px-6 py-10 md:grid-cols-[1.1fr_1fr] md:gap-12 md:rounded-[40px] md:px-14 md:py-14" style={{ background: "var(--gl-tint)" }}>
      <div className="flex flex-col items-start gap-4 md:gap-6">
        {badge(c)}
        {eyebrow(c)}
        <h1 className="an-big m-0 text-[clamp(34px,5.6vw,72px)] leading-[1.02]">{text(c, "headline", "Skin that glows, naturally.")}</h1>
        <p className="m-0 max-w-[460px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro")}</p>
        <Buttons c={c} site={site} />
      </div>
      <Photo src={c.photo} label="your best product" className="aspect-[5/4] w-full justify-self-center rounded-[24px] md:rounded-[32px]" />
    </div>
  );
}

/** One wide photo with the words laid over it. */
function HeroBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className={cn("relative flex min-h-[clamp(420px,56vw,620px)] items-end overflow-hidden rounded-[26px] md:items-center md:rounded-[40px]", heroEdge(c) && "an-bleed")} style={{ background: "var(--gl-ink)", color: "#fff" }}>
      <Photo src={c.photo} label="your best product" className="absolute inset-0 h-full w-full" quiet />
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(12,13,15,.82) 0%, rgba(12,13,15,.45) 55%, rgba(12,13,15,.15) 100%)" }} />
      <EdgeInner edge={heroEdge(c)}>
      <div className="relative flex max-w-[600px] flex-col items-start gap-4 p-6 md:gap-6 md:p-14">
          {badge(c, true)}
          {eyebrow(c, true)}
          <h1 className="an-big m-0 text-[clamp(36px,6vw,78px)] leading-[1]">{text(c, "headline", "Skin that glows, naturally.")}</h1>
          <p className="m-0 max-w-[460px] text-base leading-[1.6] opacity-85 md:text-lg">{text(c, "intro")}</p>
          <Buttons c={c} site={site} />
  
        </div>
      </EdgeInner>
    </div>
  );
}

/** Centred words over one wide photo, with a strip of three promises under it. */
function HeroSpotlight({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const rows = plainRows<{ title?: string }>(c).filter((r) => r.title).slice(0, 4);
  const promises = rows.length > 0 ? rows.map((r) => r.title as string) : ["Authentic products", "Delivery nationwide", "Easy returns"];
  return (
    <div className={cn(heroEdge(c) && "an-bleed")}>
      <div className="relative flex min-h-[clamp(400px,50vw,560px)] items-center justify-center overflow-hidden text-center" style={{ background: "var(--gl-ink)", color: "#fff" }}>
        <Photo src={c.photo} label="your best product" className="absolute inset-0 h-full w-full" quiet />
        <div className="absolute inset-0" style={{ background: "rgba(20,14,18,.42)" }} />
        <EdgeInner edge={heroEdge(c)}>
          <div className="relative mx-auto flex max-w-[760px] flex-col items-center gap-4 px-5 py-14 md:gap-6 md:px-8">
            {badge(c, true)}
            {eyebrow(c, true)}
            <h1 className="an-big m-0 text-[clamp(34px,5.6vw,72px)] leading-[1.02]">{text(c, "headline", "Skin that looks like yours, on a good day.")}</h1>
            <p className="m-0 max-w-[520px] text-base leading-[1.6] opacity-90 md:text-lg">{text(c, "intro")}</p>
            <Buttons c={c} site={site} center />
          </div>
        </EdgeInner>
      </div>
      <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 px-4 py-3.5 text-sm font-semibold" style={{ background: "var(--gl-tint)" }}>
        {promises.map((t, i) => <span key={i} className="inline-flex items-center gap-2"><span className="block size-1.5 rounded-full" style={{ background: "var(--an-act)" }} />{t}</span>)}
      </div>
    </div>
  );
}

/** One tall photo with the words on it, and two category cards beside it. */
function HeroCollection({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const rows = plainRows<{ title?: string; link?: string; photo?: string }>(c).filter((r) => r.title).slice(0, 2);
  const names = Array.from(new Set((site.products ?? []).map((p) => p.category).filter((n): n is string => !!n)));
  const fallback = [0, 1].map((i) => {
    const name = names[i] ?? (i === 0 ? "Cleansers" : "Sun care");
    const first = (site.products ?? []).find((p) => p.category === name);
    return { title: name, link: "", photo: first?.photos?.[0]?.url ?? "" };
  });
  const cards = rows.length > 0 ? rows : fallback;
  return (
    <div className="grid gap-3 rounded-[28px] p-3 md:grid-cols-[1.35fr_1fr] md:gap-4 md:rounded-[40px] md:p-5" style={{ background: "var(--gl-tint)" }}>
      <div className="relative flex min-h-[420px] items-end overflow-hidden rounded-[22px] md:min-h-[520px] md:rounded-[30px]" style={{ background: "var(--gl-ink)", color: "#fff" }}>
        <Photo src={c.photo} label="your best product" className="absolute inset-0 h-full w-full" quiet />
        <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(20,14,18,.74) 0%, rgba(20,14,18,0) 62%)" }} />
        <div className="relative flex max-w-[520px] flex-col items-start gap-3 p-5 md:gap-4 md:p-9">
          {eyebrow(c, true)}
          <h1 className="an-big m-0 text-[clamp(30px,4.6vw,58px)] leading-[1.02]">{text(c, "headline", "New in: glow serums")}</h1>
          <p className="m-0 text-base leading-[1.6] opacity-90">{text(c, "intro")}</p>
          <Buttons c={c} site={site} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-rows-2 md:gap-4">
        {cards.map((r, i) => (
          <a key={i} href={r.link ? linkFor(site, r.link) : categoryHref(site, r.title ?? "")} className="relative flex min-h-[200px] items-end overflow-hidden rounded-[22px] no-underline md:min-h-0 md:rounded-[30px]" style={{ background: "var(--an-card2)" }}>
            <Photo src={r.photo} label={r.title ?? "a category"} className="absolute inset-0 h-full w-full" quiet />
            <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(20,14,18,.6) 0%, rgba(20,14,18,0) 55%)" }} />
            <span className="an-big relative p-5 text-[26px] leading-[1] text-white md:p-6 md:text-[32px]">{r.title}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/** A centred headline and a row of round picks, one for each step of a routine. */
function HeroRitual({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const rows = plainRows<{ title?: string; link?: string; photo?: string }>(c).filter((r) => r.title).slice(0, 5);
  const picks = rows.length > 0
    ? rows.map((r) => ({ title: r.title as string, href: r.link ? linkFor(site, r.link) : shopLink(site), photo: r.photo }))
    : (site.products ?? []).slice(0, 4).map((p) => ({ title: p.name, href: `${site.basePath ?? ""}/shop/${p.slug}`, photo: p.photos?.[0]?.url }));
  return (
    <div className="flex flex-col items-center gap-5 rounded-[28px] px-5 py-10 text-center md:gap-7 md:rounded-[40px] md:px-12 md:py-14" style={{ background: "var(--gl-tint)" }}>
      {badge(c)}
      {eyebrow(c)}
      <h1 className="an-big m-0 max-w-[820px] text-[clamp(32px,5.2vw,66px)] leading-[1.04]">{text(c, "headline", "Your morning, in four steps.")}</h1>
      {text(c, "intro") && <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro")}</p>}
      {picks.length > 0 && (
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-5 md:gap-x-9">
          {picks.map((r, i) => (
            <a key={i} href={r.href} className="group flex w-[72px] flex-col items-center gap-2 no-underline md:w-[128px]">
              <Photo src={r.photo} label={r.title} className="aspect-square w-full rounded-full border transition-transform duration-300 group-hover:scale-[1.05]" />
              <span className="text-[12px] font-semibold leading-tight md:text-[15px]"><span style={muted}>{i + 1}</span> {r.title}</span>
            </a>
          ))}
        </div>
      )}
      <Buttons c={c} site={site} center />
    </div>
  );
}

/* ---------------------------------- pieces --------------------------------- */

function AboutSplit({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <Photo src={c.photo} label="you or your shop" className="aspect-[4/3] w-full rounded-[18px] md:rounded-[24px]" />
      <div className="flex flex-col gap-4">
        <h2 className="an-big m-0 text-[clamp(28px,4.6vw,52px)] leading-[1.04]">{text(c, "title", "About us")}</h2>
        <p className="m-0 whitespace-pre-line text-base leading-[1.7] md:text-lg" style={muted}>{text(c, "text")}</p>
      </div>
    </div>
  );
}

function Statement({ c }: { c: Record<string, unknown> }) {
  return (
    <p className="an-rv an-big m-0 max-w-[1000px] text-[26px] leading-[1.15] md:text-[clamp(26px,4.2vw,50px)]">
      {text(c, "before")}
      {text(c, "highlight") && <span style={{ color: "var(--an-act)" }}>{text(c, "highlight")}</span>}
      {text(c, "after")}
    </p>
  );
}

/** Contact: Rezlify chat first, WhatsApp second, then the details and a map. */
function Find({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Opening times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;

  return (
    <div className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col gap-5">
        <h2 className="an-big an-rv m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{text(c, "title", "Talk to us")}</h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Chat on Rezlify" fallbackHref={chatHref(site)} className="min-h-14 justify-center rounded-full text-base font-bold" filled={accentBg} />
          {wa && <a href={wa} className="flex min-h-12 items-center justify-center rounded-full border-[1.5px] font-semibold no-underline" style={lineBorder}>WhatsApp</a>}
          {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
        </div>
      </div>
      <MapBox address={address} className="rounded-[22px] md:rounded-[30px]" height="clamp(240px, 42vw, 480px)" />
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);
  const head = { color: ft.custom ? "var(--an-act)" : "var(--gl-spark)" } as const;

  return (
    <footer className="mt-14 pt-8 md:mt-24 md:pt-14" style={{ background: "var(--gl-ink)", color: "var(--gl-ink-tx)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "var(--gl-spark)" }} /></SiteMark></span>
          {ft.tagline && <p className="m-0 text-[15px] leading-[1.6] opacity-75">{ft.tagline}</p>}
        </div>
        {ft.showMenu && (
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={head}>PAGES</strong>
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </div>
        )}
        {ft.showSocial && (
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={head}>FOLLOW</strong>
          {site.social.length === 0 && <span className="opacity-60">—</span>}
          {site.social.map((s) => <a key={s.platform} href={safeUrl(s.url) ?? "#"} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
        </div>
        )}
        {ft.showContact && (
        <div className="col-span-2 flex flex-col gap-3 text-[15px] md:col-span-1">
          <strong className="text-xs tracking-[.1em]" style={head}>CONTACT</strong>
          <a href={chatHref(site)} className="no-underline">Chat on Rezlify</a>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
        </div>
        )}
      </div>
      {ft.links.length > 0 && <FooterLinks links={ft.links} />}
      <div className="an-wrap mt-8 flex justify-between pb-8 text-[13px] opacity-70">
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
    </footer>
  );
}
