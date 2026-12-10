import { MapBox } from "../shared/MapBox";
import { SiteMark } from "../shared/SiteMark";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./corner.css";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { chatHref, isOn, pageHref, shopLink, slugHref, text } from "../anchor/helpers";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { Cta, Faq, Gallery, Heading, Photo, Reviews, Stats, Steps } from "../shared/blocks";
import { ShopGrid } from "../shared/shop";
import { cornerVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** Corner: a bold, colourful corner-shop website. Draws one page of a published site. */
export function Corner({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root cn-root", still && "an-still")} style={cornerVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <Ticker />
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

/* --------------------------------- pieces --------------------------------- */

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-2 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:py-3.5" style={{ background: "var(--an-bg)", borderColor: "var(--an-tx)" }}>
      <Link href={slugHref(site, "")} className="an-big flex items-center gap-2 text-xl no-underline md:text-[26px]">
        <SiteMark site={site}><span className="block size-4 rotate-12 border-2" style={{ background: "var(--an-btn)", borderColor: "var(--an-tx)" }} /></SiteMark>
      </Link>
      <nav aria-label="Pages" className="hidden gap-1 text-[15px] font-bold md:flex">
        {menu.map((p) => (
          <a key={p.key} href={slugHref(site, p.slug)} className={cn("cn-nav flex min-h-10 items-center rounded-[10px] border-2 border-transparent px-3.5 no-underline", p.key === page.key && "cn-nav-on")} aria-current={p.key === page.key ? "page" : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-2">
        <BasketButton />
        <a href={shopLink(site)} className="an-btn flex min-h-[42px] items-center whitespace-nowrap px-4 text-sm font-extrabold no-underline md:min-h-[46px] md:px-[22px] md:text-[15px]" style={accentBg}>
          Shop
        </a>
      </div>
    </header>
  );
}

/** A black band of sliding words about how buying works. */
function Ticker() {
  const words = ["Fresh stock", "Fast delivery", "Pay online", "Chat on Rezlify or WhatsApp", "Order in a minute"];
  const run = [...words, ...words];
  return (
    <div className="cn-ticker" aria-label="Order online. Delivery or pickup. Chat on Rezlify or WhatsApp.">
      <div className="cn-ticker-track" aria-hidden="true">
        {[0, 1].map((n) => (
          <span key={n} className="cn-ticker-run">
            {run.map((w, i) => <span key={`${n}-${i}`}>{w}<b>✶</b></span>)}
          </span>
        ))}
      </div>
    </div>
  );
}

const pad = "pt-14 md:pt-24";

function Section({ section, site, first, pageKey }: { section: PublishedSection; site: PublishedSite; first: boolean; pageKey: string }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-4 md:pt-8" : pad}>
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
      const limit = Math.max(1, Math.min(Number(c.count) || 8, 60));
      return wrap(
        <>
          <Heading title={text(c, "title", "Our products")} intro={text(c, "intro")} />
          <ShopGrid site={site} products={all} limit={limit} filters={pageKey === "shop" || limit > 8} />
          {all.length > limit && (
            <p className="mb-0 mt-6 text-center">
              <a href={shopLink(site)} className="an-btn inline-flex min-h-12 items-center  px-7 font-bold no-underline" style={accentBg}>See all products</a>
            </p>
          )}
        </>,
        "shop",
      );
    }

    case "about":
      return section.variant === "statement" ? wrap(<Statement c={c} />) : wrap(<AboutSplit c={c} />);

    case "steps":
      return wrap(<Steps c={c} variant={section.variant} badge="" fallback="How ordering works" />);

    case "reviews":
      return wrap(<Reviews c={c} variant={section.variant} fallback="Happy customers" />, "reviews");

    case "gallery":
      return wrap(<Gallery c={c} variant={section.variant} card="cn-card" label="our shop" fallback="Gallery" />);

    case "faq":
      return wrap(<Faq c={c} variant={section.variant} fallback="Questions" />);

    case "contact":
      return wrap(<Find c={c} site={site} />, "contact");

    case "cta":
      return wrap(<Cta c={c} variant={section.variant} href={shopLink(site)} fallbackTitle="Ready to order?" fallbackLabel="Shop now" />);

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* --------------------------------- heroes --------------------------------- */

function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="cn-block grid items-center gap-6 p-5 md:grid-cols-[1.1fr_1fr] md:gap-10 md:p-10" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
      <div className="flex flex-col gap-4 md:gap-5">
        {text(c, "eyebrow") && <span className="inline-flex w-fit border-2 bg-white px-3 py-1 text-[13px] font-extrabold md:text-[14px]" style={{ borderColor: "var(--an-tx)", color: "var(--an-tx)" }}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(40px,6.6vw,92px)] leading-[.96]">{text(c, "headline", "Everything you need, one tap away.")}</h1>
        <p className="m-0 max-w-[520px] text-base font-medium leading-[1.55] md:text-xl">{text(c, "intro")}</p>
        <div className="flex flex-wrap gap-3">
          <a href={shopLink(site)} className="cn-solid flex min-h-[52px] items-center px-7 text-base font-extrabold no-underline md:min-h-[58px]">
            {text(c, "primaryLabel", "Shop now")} →
          </a>
          <a href={pageHref(site, "delivery", "#how")} className="cn-ghost flex min-h-[52px] items-center px-6 font-extrabold no-underline md:min-h-[58px]">
            {text(c, "secondaryLabel", "How to order")}
          </a>
        </div>
      </div>
      <Photo src={c.photo} label="your best products" className="cn-frame aspect-[4/3] w-full rounded-[18px] md:aspect-[5/4]" />
    </div>
  );
}

function HeroBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="cn-block an-bleed relative flex min-h-[380px] items-end overflow-hidden md:min-h-[500px]">
      <Photo src={c.photo} label="your best products" className="absolute inset-0 h-full w-full" quiet />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 20%, rgba(0,0,0,.78) 100%)" }} />
      <div className="relative mx-auto flex w-full max-w-[1232px] flex-col gap-4 p-6 text-white md:gap-5 md:p-12">
        {text(c, "eyebrow") && <span className="inline-flex w-fit border-2 px-3 py-1 text-[13px] font-extrabold" style={{ background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btnt)" }}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 max-w-[900px] text-[clamp(40px,7.4vw,96px)] leading-[.96]">{text(c, "headline", "Everything you need, one tap away.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.55] opacity-95 md:text-xl">{text(c, "intro")}</p>
        <div className="flex flex-wrap gap-3">
          <a href={shopLink(site)} className="an-btn flex min-h-[52px] items-center px-7 font-extrabold no-underline" style={accentBg}>
            {text(c, "primaryLabel", "Shop now")} →
          </a>
          <a href={pageHref(site, "delivery", "#how")} className="flex min-h-[52px] items-center border-2 border-white px-6 font-extrabold no-underline">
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
    <div className="an-rv grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <Photo src={c.photo} label="your shop" className="cn-frame aspect-[4/3] w-full" />
      <div className="flex flex-col gap-4">
        <h2 className="an-big m-0 text-[clamp(30px,5vw,56px)] leading-[1.02]">{text(c, "title", "Our story")}</h2>
        <p className="m-0 whitespace-pre-line text-base leading-[1.7] md:text-lg" style={muted}>{text(c, "text")}</p>
      </div>
    </div>
  );
}

function Statement({ c }: { c: Record<string, unknown> }) {
  return (
    <p className="an-rv an-big m-0 max-w-[1000px] text-[26px] leading-[1.15] md:text-[clamp(26px,4.4vw,54px)]">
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
        <h2 className="an-big an-rv m-0 text-[clamp(32px,5.5vw,60px)] leading-[1.02]">{text(c, "title", "Find us")}</h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
            <a href={chatHref(site)} className="an-btn flex min-h-14 items-center justify-center  text-base font-bold no-underline" style={accentBg}>{text(c, "buttonLabel", "Chat on Rezlify")}</a>
            {reach && <a href={reach} target={wa ? "_blank" : undefined} rel="noopener noreferrer" className="flex min-h-12 items-center justify-center  border-[1.5px] text-[15px] font-semibold no-underline" style={lineBorder}>{wa ? "Or chat on WhatsApp ↗" : phone ? "Or call us" : "Or email us"}</a>}
            {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
          </div>
      </div>
      <MapBox address={address} className="cn-frame" height="clamp(240px, 42vw, 520px)" />
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <footer className="mt-14 pt-8 md:mt-24 md:pt-12" style={{ background: "var(--an-tx)", color: "var(--an-bg)" }}>
      <div style={{ "--cols": site.social.length > 0 ? 3 : 2 } as React.CSSProperties} className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:gap-8 md:[grid-template-columns:1.6fr_repeat(var(--cols),1fr)]">
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><SiteMark site={site}><span className="block size-3 " style={{ background: "var(--an-act)" }} /></SiteMark></span>
          {site.tagline && <p className="m-0 text-[15px] leading-[1.6] opacity-80">{site.tagline}</p>}
        </div>
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--cn-pop)" }}>PAGES</strong>
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </div>
        {site.social.length > 0 && (
          <div className="flex flex-col gap-3 text-[15px]">
            <strong className="text-xs tracking-[.1em]" style={{ color: "var(--cn-pop)" }}>FOLLOW</strong>
            {site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
          </div>
        )}
        <div className="col-span-2 flex flex-col gap-3 text-[15px] md:col-span-1">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--cn-pop)" }}>CONTACT</strong>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
        </div>
      </div>
      <div className="an-wrap mt-8 flex justify-between pb-8 text-[13px] opacity-70">
        <span>© {site.title}</span>
        <a href="https://rezlify.com" className="no-underline">Website by Rezlify</a>
      </div>
    </footer>
  );
}
