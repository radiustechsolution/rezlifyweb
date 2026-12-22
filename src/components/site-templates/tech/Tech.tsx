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
import { heroEdge } from "../shared/hero-width";
import "../anchor/anchor.css";
import "./tech.css";
import { chatHref, isOn, money, safeUrl, shopLink, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { Cta, Faq, Gallery, Heading, Photo, Reviews, Stats, Steps } from "../shared/blocks";
import { ShopGrid, StoreStrip } from "../shared/shop";
import { Brands, Categories, FlashSale, Promos } from "../shared/store-blocks";
import { HeroSlider as Slider } from "../shared/HeroSlider";
import { showcaseProducts, slidesFrom } from "../shared/slides";
import { priceOf } from "../anchor/Product";
import { techVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** Tech: a bright, sharp online shop for phones, laptops, gadgets and electronics. Draws one page of a published site. */
export function Tech({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root tc-root", still && "an-still")} style={techVars(site) as React.CSSProperties}>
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
  const chat = chatHref(site);
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Chat on Rezlify" fallbackHref={chat} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Chat on Rezlify" fallbackHref={chat} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-flat", look.className)} {...look.attrs} style={look.style}>
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 py-3 md:gap-x-6 md:py-5">
      <a href={slugHref(site, "")} className="an-big flex items-center gap-2 text-xl no-underline md:text-2xl">
        <SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "var(--an-act)" }} /></SiteMark>
      </a>
      <form action={shopLink(site)} method="get" role="search" className="tc-search order-last w-full md:order-none md:max-w-[460px] md:flex-1">
        <input name="q" type="search" maxLength={80} placeholder="Search products" aria-label="Search products" />
        <button type="submit">Search</button>
      </form>
      <div className="flex items-center gap-2">
        <BasketButton />
        <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
        <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
      </div>
      {menu.length > (nav.buttons ? 0 : 1) && (
        <nav aria-label="Pages" className={`flex w-full gap-1 overflow-x-auto border-t pt-1 text-[15px] font-semibold md:order-last${mm !== "strip" ? " max-md:hidden" : ""}`} style={{ ...lineBorder, scrollbarWidth: "none" }}>
          {menu.map((p) => (
            <a key={p.key} href={p.href} {...ext(p)} className="flex min-h-11 shrink-0 items-center px-3.5 no-underline" style={p.current ? { color: "var(--an-act)" } : muted} aria-current={p.current ? "page" : undefined}>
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
      return wrap(section.variant === "slider" ? <HeroSlider c={c} site={site} auto={isOn(section, "slides")} /> : section.variant === "showcase" ? <HeroShowcase c={c} site={site} /> : <HeroPanel c={c} site={site} dark={section.variant !== "split"} />);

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
          <Heading title={text(c, "title", "Our products")} intro={text(c, "intro")} />
          {all.length === 0 ? (
            <p className="m-0 text-[15px]" style={muted}>Products will show here.</p>
          ) : (
            <>
              <ShopGrid total={isAll && !hasSeeAll(c) ? site.productTotal : undefined} urlFilters={isAll} site={site} products={all} limit={limit} filters={!plain} tabs={!plain} prices={!plain} cols="md:grid-cols-4" />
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
      return wrap(<Reviews c={c} variant={section.variant} fallback="What customers say" />, "reviews");

    case "gallery":
      return wrap(<Gallery c={c} variant={section.variant} card="tc-card" label="our products" fallback="From our shop" />);

    case "faq":
      return wrap(<Faq c={c} variant={section.variant} fallback="Good to know" />);

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Find c={c} site={site} />}</ContactBand>, "contact");

    case "cta":
      return wrap(<Cta site={site} c={c} variant={section.variant} href={shopLink(site)} fallbackTitle="Ready to shop?" fallbackLabel="Shop now" />);

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* ---------------------------------- heroes --------------------------------- */

function Buttons({ c, site, light }: { c: Record<string, unknown>; site: PublishedSite; light?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Shop now" fallbackHref={shopLink(site)} className="min-h-[52px] rounded-full px-7 text-base font-bold md:min-h-[58px]" filled={accentBg} />
      <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Chat on Rezlify" fallbackHref={chatHref(site)} defaultLook="outline" arrow={false} className="min-h-[52px] rounded-full px-[26px] font-semibold md:min-h-[58px]" outline={light ? { borderColor: "rgba(255,255,255,.6)" } : lineBorder} />
    </div>
  );
}

function HeroSlider({ c, site, auto }: { c: Record<string, unknown>; site: PublishedSite; auto: boolean }) {
  return <Slider slides={slidesFrom(c, site)} auto={auto} edge={heroEdge(c)} />;
}

/** Showcase: the headline beside four of the shop's own products (featured first, then on sale, then the rest). */
function HeroShowcase({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const picks = showcaseProducts(site);
  const tiles: (PublishedProduct | null)[] = [...picks, ...Array(Math.max(0, 4 - picks.length)).fill(null)];

  return (
    <div className="grid items-center gap-6 rounded-[22px] p-5 md:grid-cols-[1fr_1.15fr] md:gap-10 md:rounded-[30px] md:p-12" style={{ background: "var(--an-card2)" }}>
      <div className="flex flex-col gap-4 md:gap-6">
        {text(c, "eyebrow") && <span className="w-fit rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={accentBg}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(34px,5.4vw,66px)] leading-[1.02]">{text(c, "headline", "Big tech. Small prices.")}</h1>
        <p className="m-0 max-w-[480px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
        <Buttons c={c} site={site} />
      </div>
      <div className="grid grid-cols-2 gap-2.5 md:gap-4">
        {tiles.map((p, i) => {
          if (!p) return <div key={i} className="rounded-[16px] p-2.5 md:rounded-[20px] md:p-3" style={{ background: "var(--an-card)" }}><Photo src={null} label="a product" className="aspect-[4/3] w-full rounded-[12px]" /><div className="mt-2 text-[13px] font-bold" style={muted}>Your product</div></div>;
          const price = priceOf(p);
          const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
          return (
            <a key={p.id} href={`${site.basePath ?? ""}/shop/${p.slug}`} className="tc-card relative block rounded-[16px] p-2.5 no-underline md:rounded-[20px] md:p-3" style={{ background: "var(--an-card)" }}>
              {off > 0 && <span className="absolute right-4 top-4 z-[1] rounded-full px-2 py-0.5 text-[11px] font-bold" style={accentBg}>-{off}%</span>}
              <Photo src={p.photos[0]?.url} label={p.name} className="aspect-[4/3] w-full rounded-[12px]" />
              <div className="mt-2 truncate text-[14px] font-bold md:text-[15px]">{p.name}</div>
              <div className="text-[13px]" style={muted}>{price.from ? "From " : ""}{money(price.kobo)}</div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function HeroPanel({ c, site, dark }: { c: Record<string, unknown>; site: PublishedSite; dark: boolean }) {
  const words = text(c, "headline", "The latest tech, at fair prices.").trim().split(" ");
  const last = words.length > 2 ? words.pop() : null;
  return (
    <div className="relative grid items-center gap-6 overflow-hidden rounded-[22px] p-5 md:grid-cols-[1.1fr_1fr] md:gap-10 md:rounded-[30px] md:p-12" style={dark ? { background: "var(--tc-ink)", color: "var(--tc-ink-tx)" } : { background: "var(--an-card2)" }}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[380px] rounded-full opacity-40 blur-3xl" style={{ background: "var(--an-act)" }} />
      <div className="relative flex flex-col gap-4 md:gap-6">
        {text(c, "eyebrow") && <span className="w-fit rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={accentBg}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(34px,5.6vw,68px)] leading-[1.02]">
          {last ? <>{words.join(" ")} <span style={{ color: dark ? "#7FB0FF" : "var(--an-act)" }}>{last}</span></> : words.join(" ")}
        </h1>
        <p className="m-0 max-w-[480px] text-base leading-[1.6] md:text-xl" style={dark ? { opacity: 0.78 } : muted}>{text(c, "intro")}</p>
        <Buttons c={c} site={site} light={dark} />
      </div>
      <Photo src={c.photo} label="your best product" className="relative aspect-[4/3] w-full rounded-[18px] md:aspect-[5/4] md:rounded-[24px]" />
    </div>
  );
}

/* ---------------------------------- pieces --------------------------------- */

function AboutSplit({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <Photo src={c.photo} label="your shop" className="aspect-[4/3] w-full rounded-[18px] md:rounded-[24px]" />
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
  const head = { color: ft.custom ? "var(--an-act)" : "#7FB0FF" } as const;

  return (
    <footer className="mt-14 pt-8 md:mt-24 md:pt-14" style={{ background: "var(--tc-ink)", color: "var(--tc-ink-tx)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "#7FB0FF" }} /></SiteMark></span>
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
