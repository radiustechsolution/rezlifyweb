import { MapBox } from "../shared/MapBox";
import { SignupSection } from "../shared/SignupSection";
import { anySection, isNewLook } from "../shared/AnySection";
import { ProductGrid } from "../shared/ProductGrid";
import { footerOf, FooterLinks } from "../shared/footer";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { ContactBand, SectionBand } from "../shared/band";
import { SiteMark } from "../shared/SiteMark";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./feast.css";
import { isOn, pageHref, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { ext, navFor } from "../shared/navFor";
import { navLook } from "../hearth/navLook";
import { MobileMenu, type MobileStyle } from "../hearth/MobileMenu";
import { BookingForm } from "../studio/BookingForm";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { Cta, Faq, Gallery, Heading, Photo, Menu, Reviews, Stats, Steps } from "../shared/blocks";
import { feastVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;

/** Feast: a warm website for restaurants, bakeries and caterers. Draws one page of a published site. */
export function Feast({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root fs-root", still && "an-still")} style={feastVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <div className="an-wrap">
          <Header site={site} page={page} />
          {lookup ? (
            <OrderLookup site={site.name} enabled={!site.basePath} />
          ) : product ? (
            <ProductPage site={site} product={product} />
          ) : (
            page.sections.map((section, i) => <div key={section.id} data-rz-section={section.id}><Section section={section} site={site} first={i === 0} /></div>)
          )}
        </div>
        <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- pieces --------------------------------- */

const bookHref = (site: PublishedSite, service?: string) => {
  const [base] = pageHref(site, "book", "#book").split("#");
  return service ? `${base}${base.includes("?") ? "&" : "?"}service=${encodeURIComponent(service)}#book` : `${base}#book`;
};

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu && p.key !== "book"));
  const menu = nav.links;
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Reserve a table" fallbackHref={bookHref(site)} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-5 text-sm font-bold md:min-h-[46px] md:px-[24px] md:text-[15px]" filled={accentBg} />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Reserve a table" fallbackHref={bookHref(site)} className="hr-btn min-h-[42px] whitespace-nowrap rounded-full px-5 text-sm font-bold md:min-h-[46px] md:px-[24px] md:text-[15px]" filled={accentBg} />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-flat", look.className)} {...look.attrs} style={look.style}>
    <header className="flex items-center justify-between gap-3 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:py-5">
      <a href={slugHref(site, "")} className="an-big flex items-center gap-2 text-xl no-underline md:text-2xl">
        <SiteMark site={site}><span className="block size-3 rounded-[4px]" style={{ background: "var(--an-act)" }} /></SiteMark>
      </a>
      <nav aria-label="Pages" className="hidden gap-0.5 text-[15px] font-medium md:flex">
        {menu.map((p) => (
          <a key={p.key} href={p.href} {...ext(p)} className="flex min-h-11 items-center px-4 no-underline" style={p.current ? undefined : muted} aria-current={p.current ? "page" : undefined}>
            {p.label}
          </a>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-2">
        <BasketButton />
        <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
        <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
      </div>
    </header>
    </div>
  );
}

const pad = "pt-14 md:pt-24";

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-4 md:pt-8" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  if (section.type === "rsvp" || section.type === "form") return <SignupSection section={section} site={site} />;

  switch (isNewLook(section, site.templateKey) ? "shared" : section.type) {
    case "hero":
      return section.variant === "banner" ? wrap(<HeroBanner c={c} site={site} />) : wrap(<HeroSplit c={c} site={site} />);

    case "stats":
      return wrap(<Stats c={c} variant={section.variant} />);

    case "menu":
      return wrap(<Menu c={c} variant={section.variant} card="fs-card" orderHref={(dish) => bookHref(site, dish)} />, "menu");

    case "about":
      return section.variant === "statement" ? wrap(<Statement c={c} />) : wrap(<AboutSplit c={c} />);

    case "steps":
      return wrap(<Steps c={c} variant={section.variant} badge="rounded-[12px]" fallback="How to order" />, "how");

    case "reviews":
      return wrap(<Reviews c={c} variant={section.variant} fallback="What guests say" />, "reviews");

    case "gallery":
      return wrap(<Gallery c={c} variant={section.variant} card="fs-card" label="our kitchen" fallback="From our kitchen" />);

    case "faq":
      return wrap(<Faq c={c} variant={section.variant} fallback="Good to know" />);

    case "booking": {
      const services = text(c, "services").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30);
      return wrap(
        <div className="an-rv grid gap-6 md:grid-cols-[5fr_7fr] md:gap-12">
          <div className="flex flex-col gap-3">
            <h2 className="an-big m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{text(c, "title", "Reserve a table or place an order")}</h2>
            <p className="m-0 text-[16px] leading-[1.6] md:text-[18px]" style={muted}>{text(c, "intro", "Fill this in and we will call you soon.")}</p>
            {(site.contact.phone || site.contact.email) && (
              <p className="m-0 text-[15px]" style={muted}>
                Prefer to talk? {site.contact.phone && <a href={`tel:${site.contact.phone.replace(/[^\d+]/g, "")}`} className="font-bold" style={{ color: "var(--an-act)" }}>{site.contact.phone}</a>}
              </p>
            )}
          </div>
          <div className="rounded-[22px] border p-5 md:p-7" style={cardStyle}>
            <BookingForm site={site.name} enabled={!site.basePath} services={services} serviceLabel="What would you like?" placeholder="Choose one" detailsLabel="Number of guests, or what you would like to order?" buttonLabel={text(c, "buttonLabel", "Send")} thanks={text(c, "thanks", "Thank you! We will call you soon.")} />
          </div>
        </div>,
        "book",
      );
    }

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Find c={c} site={site} />}</ContactBand>, "contact");

    case "cta":
      return wrap(<Cta site={site} c={c} variant={section.variant} href={bookHref(site)} fallbackTitle="Hungry yet?" fallbackLabel="Reserve a table" />);

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    case "products": {
      const { list: all, all: isAll } = productsFor(site, c, section.id);
      const limit = Math.max(1, Math.min(Number(c.count) || 8, 24));
      return wrap(
        <>
          <Heading title={text(c, "title", "Order online")} intro={text(c, "intro")} />
          {all.length === 0 ? (
            <p className="m-0 text-[15px]" style={muted}>Products will show here.</p>
          ) : (
            <>
              <ProductGrid site={site} products={all} limit={limit} urlFilters={isAll} total={isAll && !hasSeeAll(c) ? site.productTotal : undefined} />
              <SeeAll site={site} c={c} />
            </>
          )}
        </>,
        "shop",
      );
    }

    default:
      return anySection(section, site, wrap);
  }
}

/* --------------------------------- heroes --------------------------------- */

function Buttons({ c, site, light }: { c: Record<string, unknown>; site: PublishedSite; light?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Reserve a table" fallbackHref={bookHref(site)} className="min-h-[52px] rounded-full px-7 text-base font-bold md:min-h-[58px]" filled={accentBg} />
      <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="See the menu" fallbackHref={pageHref(site, "menu", "#menu")} defaultLook="outline" arrow={false} className="min-h-[52px] rounded-full px-[26px] font-semibold md:min-h-[58px]" outline={light ? { borderColor: "rgba(255,255,255,.6)" } : lineBorder} />
    </div>
  );
}

function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1.1fr_1fr] md:gap-12">
      <div className="flex flex-col gap-4 md:gap-6">
        {text(c, "eyebrow") && <span className="text-[13px] font-semibold md:text-[15px]" style={{ color: "var(--an-act)" }}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(38px,6.8vw,84px)] leading-[1]">{text(c, "headline", "Good food, made fresh for you.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
        <Buttons c={c} site={site} />
      </div>
      <Photo src={c.photo} label="your food" className="aspect-[4/3] w-full rounded-[22px] md:aspect-[4/5] md:rounded-[32px]" />
    </div>
  );
}

function HeroBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="an-bleed relative flex min-h-[460px] items-end overflow-hidden rounded-[22px] md:min-h-[600px] md:rounded-[32px]">
      <Photo src={c.photo} label="your food" className="absolute inset-0 h-full w-full" quiet />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.1) 0%, rgba(0,0,0,.72) 100%)" }} />
      <div className="relative mx-auto flex w-full max-w-[1232px] flex-col gap-4 p-6 text-white md:gap-5 md:p-12">
        {text(c, "eyebrow") && <span className="text-[13px] font-semibold opacity-85 md:text-[15px]">{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 max-w-[900px] text-[clamp(36px,6.6vw,80px)] leading-[1]">{text(c, "headline", "Good food, made fresh for you.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.6] opacity-90 md:text-xl">{text(c, "intro")}</p>
        <Buttons c={c} site={site} light />
      </div>
    </div>
  );
}

/* -------------------------------- sections -------------------------------- */

function AboutSplit({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <Photo src={c.photo} label="your restaurant" className="aspect-[4/3] w-full rounded-[22px] md:rounded-[30px]" />
      <div className="flex flex-col gap-4">
        <h2 className="an-big m-0 text-[clamp(28px,4.6vw,52px)] leading-[1.04]">{text(c, "title", "Our story")}</h2>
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

function Find({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Opening times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  const reach = wa ?? (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : email ? `mailto:${email}` : null);

  return (
    <div className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col gap-5">
        <h2 className="an-big an-rv m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{text(c, "title", "Find us")}</h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        {reach && (
          <div className="flex flex-col gap-2.5">
            <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Chat with us" fallbackHref={reach} className="min-h-14 justify-center rounded-full text-base font-bold" filled={accentBg} />
            {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
          </div>
        )}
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

  return (
    <footer className="mt-14 border-t pt-8 md:mt-24 md:pt-12" style={{ ...lineBorder, background: "var(--an-card)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><SiteMark site={site}><span className="block size-3 rounded-[4px]" style={{ background: "var(--an-act)" }} /></SiteMark></span>
          {ft.tagline && <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{ft.tagline}</p>}
        </div>
        {ft.showMenu && (
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>PAGES</strong>
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </div>
        )}
        {ft.showSocial && (
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>FOLLOW</strong>
          {site.social.length === 0 && <span style={muted}>—</span>}
          {site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
        </div>
        )}
        {ft.showContact && (
        <div className="col-span-2 flex flex-col gap-3 text-[15px] md:col-span-1">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>CONTACT</strong>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
        </div>
        )}
      </div>
      {ft.links.length > 0 && <FooterLinks links={ft.links} />}
      <div className="an-wrap mt-8 flex justify-between pb-8 text-[13px]" style={muted}>
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
    </footer>
  );
}
