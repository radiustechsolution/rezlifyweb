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
import "../anchor/anchor.css";
import "./mall.css";
import { chatHref, isOn, items, linkFor, money, safeUrl, shopLink, slugHref, text, productsFor, categoryHref, categoriesOf, headerContent } from "../anchor/helpers";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { Cta, Faq, Gallery, Heading, Photo, Reviews, Stats, Steps } from "../shared/blocks";
import { ShopGrid, StoreStrip } from "../shared/shop";
import { Brands, Categories, FlashSale, Promos } from "../shared/store-blocks";
import { HeroSlider } from "../shared/HeroSlider";
import { showcaseProducts, slidesFrom } from "../shared/slides";
import { Icon, isIconKey } from "../shared/icons";
import { priceOf } from "../anchor/Product";
import { mallVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** Mall: a busy general store with a category menu beside the banner, for shops that sell many kinds of things. Draws one page of a published site. */
export function Mall({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root ml-root", still && "an-still")} style={mallVars(site) as React.CSSProperties}>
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
      <form action={shopLink(site)} method="get" role="search" className="ml-search order-last w-full md:order-none md:max-w-[460px] md:flex-1">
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
      return wrap(<Gallery c={c} variant={section.variant} card="ml-card" label="our products" fallback="From our shop" />);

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

/** The names to list down the side: the shop\'s own product categories, or else the ones on its category section. */
function menuNames(site: PublishedSite): string[] {
  const fromProducts = categoriesOf(site).map((c) => c.name);
  if (fromProducts.length > 0) return fromProducts.slice(0, 14);
  const names: string[] = [];
  for (const page of site.pages) for (const s of page.sections) if (s.type === "categories" && Array.isArray(s.content.items)) for (const it of s.content.items as { name?: unknown }[]) if (typeof it?.name === "string" && it.name) names.push(it.name);
  return names.slice(0, 14);
}

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  switch (section.variant) {
    case "slider":
      return <HeroMenu c={c} site={site} menu banner={<HeroSlider slides={slidesFrom(c, site)} auto={isOn(section, "slides")} minHeight="clamp(340px, 40vw, 460px)" />} />;
    case "tiles":
      return <HeroTiles c={c} site={site} />;
    case "strip":
      return <HeroStrip c={c} site={site} />;
    case "wide":
      return <HeroMenu c={c} site={site} menu={false} />;
    default:
      return <HeroMenu c={c} site={site} menu />;
  }
}

/** The big banner: a photo with the words over it. */
function Banner({ c, site, className }: { c: Record<string, unknown>; site: PublishedSite; className?: string }) {
  return (
    <div className={cn("relative flex items-end overflow-hidden rounded-[18px] md:rounded-[22px]", className)}>
      <Photo src={c.photo} label="your best offer" className="absolute inset-0 h-full w-full" quiet />
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(20,16,12,.82) 0%, rgba(20,16,12,.45) 55%, rgba(20,16,12,.1) 100%)" }} />
      <div className="relative flex w-full max-w-[640px] flex-col gap-3.5 p-6 text-white md:gap-5 md:p-10">
        {text(c, "eyebrow") && <span className="w-fit rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={accentBg}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(30px,5vw,60px)] leading-[1.02]">{text(c, "headline", "Everything you need, in one place.")}</h1>
        <p className="m-0 max-w-[480px] text-base leading-[1.6] opacity-90 md:text-lg">{text(c, "intro")}</p>
        <Buttons c={c} site={site} light />
      </div>
    </div>
  );
}

/** A big banner with two smaller offers stacked beside it (the first two rows of the hero's list). */
function HeroTiles({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const tiles = items<{ tag?: string; title?: string; text?: string; label?: string; btnIcon?: string; link?: string }>(c).filter((t) => t.title).slice(0, 2);
  const fallback = [{ tag: "New in", title: "Fresh arrivals", label: "See all" }, { tag: "Free delivery", title: "On orders over ₦50,000", label: "Details" }];
  const shown = tiles.length > 0 ? tiles : fallback;
  return (
    <div className="grid gap-3 md:grid-cols-[1.7fr_1fr] md:gap-4">
      <Banner c={c} site={site} className="min-h-[340px] md:min-h-[460px]" />
      <div className="grid gap-3 md:gap-4">
        {shown.map((t, i) => (
          <div key={i} className="flex min-h-[170px] flex-col items-start justify-between gap-3 rounded-[18px] p-5 md:rounded-[22px] md:p-6" style={i === 0 ? { background: "var(--an-card2)" } : { background: "var(--ml-ink)", color: "var(--ml-ink-tx)" }}>
            <div>
              {"tag" in t && t.tag && <div className="text-[13px] font-bold" style={i === 0 ? { color: "var(--an-act)" } : { color: "#FDBA74" }}>{t.tag}</div>}
              <div className="an-big mt-1 text-[clamp(20px,2.2vw,28px)] leading-[1.1]">{t.title}</div>
              {"text" in t && t.text && <p className="m-0 mt-1.5 text-[14px] leading-[1.5] opacity-80">{t.text}</p>}
            </div>
            <a href={linkFor(site, "link" in t ? t.link : "")} {...(/^https?:\/\//i.test(linkFor(site, "link" in t ? t.link : "")) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="an-btn inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold no-underline" style={i === 0 ? accentBg : { background: "#fff", color: "#26211B" }}>
              {"btnIcon" in t && isIconKey(t.btnIcon) && <Icon name={t.btnIcon} size={18} />}
              {t.label || "Shop now"}{"btnIcon" in t && isIconKey(t.btnIcon) ? null : " →"}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A banner with four of the shop's own products sitting just under it (featured first, then on sale). */
function HeroStrip({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const picks = showcaseProducts(site);
  const cards: (PublishedProduct | null)[] = [...picks, ...Array(Math.max(0, 4 - picks.length)).fill(null)];
  return (
    <div>
      <Banner c={c} site={site} className="min-h-[360px] pb-16 md:min-h-[480px] md:pb-24" />
      <div className="relative z-[1] mx-3 -mt-14 grid grid-cols-2 gap-2.5 md:mx-10 md:-mt-20 md:grid-cols-4 md:gap-4">
        {cards.map((p, i) => {
          if (!p) return <div key={i} className="rounded-[14px] border p-2.5 md:rounded-[18px] md:p-3" style={{ ...lineBorder, background: "var(--an-card)" }}><Photo src={null} label="a product" className="aspect-[4/3] w-full rounded-[10px]" /><div className="mt-2 text-[13px] font-bold" style={muted}>Your product</div></div>;
          const price = priceOf(p);
          const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
          return (
            <a key={p.id} href={`${site.basePath ?? ""}/shop/${p.slug}`} className="ml-card relative block rounded-[14px] border p-2.5 no-underline md:rounded-[18px] md:p-3" style={{ ...lineBorder, background: "var(--an-card)" }}>
              {off > 0 && <span className="absolute right-4 top-4 z-[1] rounded-full px-2 py-0.5 text-[11px] font-bold" style={accentBg}>-{off}%</span>}
              <Photo src={p.photos[0]?.url} label={p.name} className="aspect-[4/3] w-full rounded-[10px]" />
              <div className="mt-2 truncate text-[14px] font-bold">{p.name}</div>
              <div className="text-[13px]" style={muted}>{price.from ? "From " : ""}{money(price.kobo)}</div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function HeroMenu({ c, site, menu, banner }: { c: Record<string, unknown>; site: PublishedSite; menu: boolean; banner?: ReactNode }) {
  const names = menu ? menuNames(site) : [];
  const base = shopLink(site).replace(/#shop$/, "");
  const link = (name: string) => categoryHref(site, name);

  return (
    <div className={cn("grid gap-3 md:gap-4", names.length > 0 && "md:grid-cols-[250px_1fr]")}>
      {names.length > 0 && (
        <>
          <nav aria-label="Categories" className="hidden overflow-hidden rounded-[16px] border md:block" style={{ ...lineBorder, background: "var(--an-card)" }}>
            <div className="border-b px-4 py-3 text-[13px] font-extrabold tracking-[.08em]" style={{ ...lineBorder, color: "var(--an-act)" }}>CATEGORIES</div>
            {names.map((n) => (
              <a key={n} href={link(n)} className="flex min-h-11 items-center justify-between gap-2 px-4 text-[15px] font-medium no-underline hover:bg-[var(--an-card2)]">
                <span>{n}</span><span aria-hidden="true" style={muted}>›</span>
              </a>
            ))}
          </nav>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 md:hidden" style={{ scrollbarWidth: "none" }}>
            {names.map((n) => (
              <a key={n} href={link(n)} className="flex min-h-10 shrink-0 items-center rounded-full border-[1.5px] px-4 text-sm font-semibold no-underline" style={lineBorder}>{n}</a>
            ))}
          </div>
        </>
      )}
      {banner ?? <Banner c={c} site={site} className="min-h-[340px] md:min-h-[460px]" />}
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
  const head = { color: ft.custom ? "var(--an-act)" : "#FDBA74" } as const;

  return (
    <footer className="mt-14 pt-8 md:mt-24 md:pt-14" style={{ background: "var(--ml-ink)", color: "var(--ml-ink-tx)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><SiteMark site={site}><span className="block size-3 rounded-full" style={{ background: "#FDBA74" }} /></SiteMark></span>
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
