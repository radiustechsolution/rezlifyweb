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
import "./fashion.css";
import { chatHref, isOn, items, linkFor, safeUrl, shopLink, slugHref, text, productsFor, categoryHref, categoriesOf, headerContent } from "../anchor/helpers";
import { HeroSlider } from "../shared/HeroSlider";
import { slidesFrom } from "../shared/slides";
import { Icon, isIconKey } from "../shared/icons";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { Cta, Faq, Gallery, Heading, Photo, Reviews, Stats, Steps } from "../shared/blocks";
import { ShopGrid, StoreStrip } from "../shared/shop";
import { Brands, Categories, FlashSale, Promos } from "../shared/store-blocks";
import { fashionVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** Fashion: a soft, neutral online shop for clothes, shoes, bags and beauty, with a search that suggests categories as chips. Draws one page of a published site. */
export function Fashion({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root fa-root", still && "an-still")} style={fashionVars(site) as React.CSSProperties}>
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
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Chat on Rezlify" fallbackHref={chatHref(site)} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Chat on Rezlify" fallbackHref={chatHref(site)} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-flat", look.className)} {...look.attrs} style={look.style}>
    <header className="py-3 md:py-5">
      <div className="grid grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <form action={shopLink(site)} method="get" role="search" className="fa-search hidden w-full max-w-[300px] md:flex">
          <input name="q" type="search" maxLength={80} placeholder="Search" aria-label="Search products" />
          <button type="submit" aria-label="Search">⌕</button>
        </form>
        <a href={slugHref(site, "")} className="an-big flex items-center gap-2 text-2xl no-underline md:justify-self-center md:text-[28px]">
          <SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "var(--an-act)" }} /></SiteMark>
        </a>
        <div className="flex items-center justify-end gap-2">
          <BasketButton />
          <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
          <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
        </div>
      </div>
      {menu.length > (nav.buttons ? 0 : 1) && (
        <nav aria-label="Pages" className={`mt-2 flex gap-1 overflow-x-auto text-[15px] font-semibold md:mt-3 md:justify-center${mm !== "strip" ? " max-md:hidden" : ""}`} style={{ scrollbarWidth: "none" }}>
          {menu.map((p) => (
            <a key={p.key} href={p.href} {...ext(p)} className="flex min-h-11 shrink-0 items-center px-3.5 no-underline" style={p.current ? { color: "var(--an-tx)", textDecoration: "underline", textUnderlineOffset: 8 } : muted} aria-current={p.current ? "page" : undefined}>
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
      return wrap(<><Hero section={section} site={site} /><SearchChips site={site} /></>);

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
      return wrap(<Gallery c={c} variant={section.variant} card="fa-card" label="our looks" fallback="Style notes" />);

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

function Buttons({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Shop now" fallbackHref={shopLink(site)} className="min-h-[52px] rounded-full px-7 text-base font-bold md:min-h-[58px]" filled={accentBg} />
      <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Chat on Rezlify" fallbackHref={chatHref(site)} defaultLook="outline" arrow={false} className="min-h-[52px] rounded-full px-[26px] font-semibold md:min-h-[58px]" outline={lineBorder} />
    </div>
  );
}

/** Popular categories as chips under the hero, beside a search box. */
function SearchChips({ site }: { site: PublishedSite }) {
  const names = categoriesOf(site).map((c) => c.name);
  const fallback: string[] = [];
  for (const pg of site.pages) for (const sec of pg.sections) if (sec.type === "categories" && Array.isArray(sec.content.items)) for (const it of sec.content.items as { name?: unknown }[]) if (typeof it?.name === "string" && it.name) fallback.push(it.name);
  // Chips are real names only: the shop's categories, else the names in the "Shop by category" section. Unfilled "[Category 1]" rows never show.
  const real = fallback.filter((n) => !n.trim().startsWith("["));
  const chips = [...new Set(names.length > 0 ? names : real)].slice(0, 8);
  const base = shopLink(site).replace(/#shop$/, "");

  return (
    <div className="mx-auto mt-8 flex w-full max-w-[760px] flex-col items-center gap-3.5 md:mt-12">
      <form action={shopLink(site)} method="get" role="search" className="fa-search fa-search-big w-full">
        <input name="q" type="search" maxLength={80} placeholder="What are you looking for today?" aria-label="Search products" />
        <button type="submit">Search</button>
      </form>
      {chips.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2" aria-label="Popular categories" role="group">
          {chips.map((n) => (
            <a key={n} href={categoryHref(site, n)} className="flex min-h-10 items-center rounded-full border-[1.5px] px-4 text-sm font-semibold no-underline" style={lineBorder}>{n}</a>
          ))}
        </div>
      )}
    </div>
  );
}

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  switch (section.variant) {
    case "slider":
      return <HeroSlider slides={slidesFrom(c, site)} edge={heroEdge(c)} auto={isOn(section, "slides")} minHeight="clamp(380px, 50vw, 560px)" />;
    case "duo":
      return <HeroDuo c={c} site={site} />;
    case "split":
      return <HeroSplit c={c} site={site} />;
    default:
      return <HeroCentered c={c} site={site} />;
  }
}

/** Two big category panels side by side, like Women and Men. The panels are the first two rows of the hero's list. */
function HeroDuo({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const rows = items<{ title?: string; label?: string; btnIcon?: string; link?: string; photo?: string }>(c).filter((r) => r.title).slice(0, 2);
  const panels = rows.length > 0 ? rows : [{ title: "Women", label: "Shop women", link: "", photo: "" }, { title: "Men", label: "Shop men", link: "", photo: "" }];
  return (
    <div className="flex flex-col gap-5 md:gap-8">
      <div className="flex flex-col items-center gap-3 text-center">
        {text(c, "eyebrow") && <span className="w-fit rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={{ background: "var(--an-card2)" }}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 max-w-[900px] text-[clamp(34px,6vw,76px)] leading-[1]">{text(c, "headline", "Style that fits you.")}</h1>
        {text(c, "intro") && <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro")}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:gap-5">
        {panels.map((p, i) => (
          <a key={i} href={linkFor(site, p.link)} className="relative flex aspect-[4/5] items-end overflow-hidden rounded-[22px] no-underline sm:aspect-[1/1] md:rounded-[34px]">
            <Photo src={p.photo} label={p.title ?? "a look"} className="absolute inset-0 h-full w-full" quiet />
            <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(20,16,12,.7) 0%, rgba(20,16,12,0) 55%)" }} />
            <div className="relative flex w-full flex-col items-start gap-3 p-5 text-white md:p-8">
              <div className="an-big text-[clamp(28px,4vw,52px)] leading-[1]">{p.title}</div>
              <span className="an-btn inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold" style={{ background: "#fff", color: "#1C1917" }}>{isIconKey(p.btnIcon) && <Icon name={p.btnIcon} size={18} />}{p.label || "Shop now"}{isIconKey(p.btnIcon) ? null : " →"}</span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function HeroCentered({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  return (
    <div className="flex flex-col items-center gap-4 text-center md:gap-6">
      {text(c, "eyebrow") && <span className="w-fit rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={{ background: "var(--an-card2)" }}>{text(c, "eyebrow")}</span>}
      <h1 className="an-big m-0 max-w-[900px] text-[clamp(40px,7.4vw,96px)] leading-[.98]">{text(c, "headline", "Style that fits you.")}</h1>
      <p className="m-0 max-w-[540px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
      <Buttons c={c} site={site} />
      <div className="mt-4 grid w-full max-w-[1000px] grid-cols-3 gap-2.5 md:mt-8 md:gap-5">
        <Photo src={photos[1]} label="a look" className="aspect-[3/4] w-full rounded-[22px] md:mt-10 md:rounded-[34px]" />
        <Photo src={photos[0]} label="your best look" className="aspect-[3/4] w-full rounded-[22px] md:rounded-[34px]" />
        <Photo src={photos[2]} label="a look" className="aspect-[3/4] w-full rounded-[22px] md:mt-10 md:rounded-[34px]" />
      </div>
    </div>
  );
}

function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1.1fr_1fr] md:gap-12">
      <div className="flex flex-col gap-4 md:gap-6">
        {text(c, "eyebrow") && <span className="w-fit rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={{ background: "var(--an-card2)" }}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(38px,6.4vw,84px)] leading-[.98]">{text(c, "headline", "Style that fits you.")}</h1>
        <p className="m-0 max-w-[480px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
        <Buttons c={c} site={site} />
      </div>
      <Photo src={c.photo} label="your best look" className="aspect-[4/5] w-full rounded-[28px] md:rounded-[40px]" />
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
  const head = { color: ft.custom ? "var(--an-act)" : "#D3B49C" } as const;

  return (
    <footer className="mt-14 pt-8 md:mt-24 md:pt-14" style={{ background: "var(--fa-ink)", color: "var(--fa-ink-tx)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "#D3B49C" }} /></SiteMark></span>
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
