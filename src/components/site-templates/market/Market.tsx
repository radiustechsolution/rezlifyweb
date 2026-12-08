import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./market.css";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { items, isOn, pageHref, safeUrl, slugHref, text } from "../anchor/helpers";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductCard, ProductPage } from "../anchor/Product";
import { marketVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;

/** Market: a clean, friendly store website. Draws one page of a published site. */
export function Market({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root mk-root", still && "an-still")} style={marketVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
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

/* --------------------------------- pieces --------------------------------- */

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  return (
    <header className="flex items-center justify-between gap-3 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:py-5">
      <Link href={slugHref(site, "")} className="an-big flex items-center gap-2 text-xl no-underline md:text-2xl">
        <span className="block size-3 rounded-full" style={{ background: "var(--an-act)" }} />
        {site.title}
      </Link>
      <nav aria-label="Pages" className="hidden gap-0.5 text-[15px] font-medium md:flex">
        {menu.map((p) => (
          <a key={p.key} href={slugHref(site, p.slug)} className="flex min-h-11 items-center px-4 no-underline" style={p.key === page.key ? undefined : muted} aria-current={p.key === page.key ? "page" : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-2">
        <BasketButton />
        <a href={pageHref(site, "shop", "#shop")} className="an-btn flex min-h-[42px] items-center whitespace-nowrap rounded-full px-4 text-sm font-bold no-underline md:min-h-[46px] md:px-[22px] md:text-[15px]" style={accentBg}>
          Shop
        </a>
      </div>
    </header>
  );
}

function Photo({ src, label, className }: { src?: unknown; label: string; className?: string }) {
  const url = safeUrl(src);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" /> : <span>Photo</span>}
    </div>
  );
}

function Heading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="an-rv mb-5 flex flex-col gap-2 md:mb-9 md:flex-row md:items-end md:justify-between md:gap-8">
      <h2 className="an-big m-0 text-[clamp(32px,5.5vw,60px)] leading-[1.02]">{title}</h2>
      {intro && <p className="m-0 max-w-[380px] text-[15px] leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
    </div>
  );
}

const pad = "pt-14 md:pt-24";

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-4 md:pt-8" : pad}>
      {children}
    </section>
  );

  switch (section.type) {
    case "hero":
      return section.variant === "banner" ? wrap(<HeroBanner c={c} site={site} />) : wrap(<HeroSplit c={c} site={site} />);

    case "stats": {
      const points = items<{ value?: string; label?: string }>(c);
      return wrap(
        <div className="an-rv grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {points.map((p, i) => (
            <div key={i} className="rounded-[18px] border p-4 md:p-5" style={cardStyle}>
              <strong className="block text-base md:text-lg">{p.value}</strong>
              <span className="mt-1 block text-[13px] leading-snug md:text-[14px]" style={muted}>{p.label}</span>
            </div>
          ))}
        </div>,
      );
    }

    case "products": {
      const all = site.products ?? [];
      const limit = Math.max(1, Math.min(Number(c.count) || 8, 24));
      return wrap(
        <>
          <Heading title={text(c, "title", "Our products")} intro={text(c, "intro")} />
          {all.length === 0 ? (
            <p className="m-0 text-[15px]" style={muted}>Products will show here.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
              {all.slice(0, limit).map((p) => <ProductCard key={p.id} site={site} product={p} />)}
            </div>
          )}
          {all.length > limit && (
            <p className="mb-0 mt-6 text-center">
              <a href={pageHref(site, "shop", "#shop")} className="an-btn inline-flex min-h-12 items-center rounded-full px-7 font-bold no-underline" style={accentBg}>See all products</a>
            </p>
          )}
        </>,
        "shop",
      );
    }

    case "about":
      return section.variant === "statement" ? wrap(<Statement c={c} />) : wrap(<AboutSplit c={c} />);

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "How ordering works")} />
          <div className="grid gap-3 md:grid-cols-4 md:gap-5">
            {steps.map((s, i) => (
              <div key={i} className="an-rv rounded-[20px] border p-5 md:p-6" style={cardStyle}>
                <span className="flex size-10 items-center justify-center rounded-full text-base font-extrabold" style={accentBg}>{i + 1}</span>
                <h3 className="an-big mb-0 mt-4 text-[22px] leading-tight">{s.title}</h3>
                <p className="mb-0 mt-2 text-[15px] leading-[1.6]" style={muted}>{s.text}</p>
              </div>
            ))}
          </div>
        </>,
      );
    }

    case "reviews": {
      const list = items<{ name?: string; text?: string; role?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Happy customers")} intro={text(c, "intro")} />
          <div className="grid gap-3 md:grid-cols-3 md:gap-5">
            {list.map((r, i) => (
              <figure key={i} className="an-rv m-0 flex flex-col gap-4 rounded-[20px] border p-5 md:p-6" style={cardStyle}>
                <span aria-hidden="true" className="text-lg tracking-widest" style={{ color: "var(--an-act)" }}>★★★★★</span>
                <blockquote className="m-0 text-[16px] leading-[1.6]">{r.text}</blockquote>
                <figcaption className="mt-auto text-[14px]">
                  <strong>{r.name}</strong>
                  {r.role && <span style={muted}> · {r.role}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </>,
        "reviews",
      );
    }

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null];
      return wrap(
        <>
          <Heading title={text(c, "title", "Gallery")} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
            {shown.map((p, i) => (
              <Photo key={i} src={p} label="our shop" className="mk-card h-[160px] rounded-[18px] md:h-[300px] md:rounded-[24px]" />
            ))}
          </div>
        </>,
      );
    }

    case "faq": {
      const faqs = items<{ q?: string; a?: string }>(c);
      return wrap(
        <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-12">
          <Heading title={text(c, "title", "Questions")} />
          <div className="flex flex-col gap-3">
            {faqs.map((f, i) => (
              <details key={i} className="an-faq rounded-[16px] border px-5" style={cardStyle}>
                <summary className="flex min-h-[62px] items-center justify-between gap-4 text-base font-bold md:text-[18px]">
                  {f.q}
                  <span className="an-plus text-[26px] leading-none" style={{ color: "var(--an-act)" }} aria-hidden="true">+</span>
                </summary>
                <p className="m-0 pb-5 text-[15px] leading-[1.6]" style={muted}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>,
      );
    }

    case "contact":
      return wrap(<Find c={c} site={site} />, "contact");

    case "cta":
      return wrap(
        <div className="an-rv flex flex-col items-start gap-4 rounded-[28px] p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:rounded-[36px] md:p-12" style={accentBg}>
          <div>
            <h2 className="an-big m-0 text-[clamp(30px,5vw,56px)] leading-[1.02]">{text(c, "title", "Ready to order?")}</h2>
            {text(c, "text") && <p className="mb-0 mt-3 max-w-[460px] text-[16px] leading-[1.55] opacity-90">{text(c, "text")}</p>}
          </div>
          <a href={pageHref(site, "shop", "#shop")} className="an-btn flex min-h-[54px] items-center rounded-full px-8 text-[16px] font-extrabold no-underline" style={{ background: "var(--an-btnt)", color: "var(--an-btn)" }}>
            {text(c, "buttonLabel", "Shop now")} ↗
          </a>
        </div>,
      );

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* --------------------------------- heroes --------------------------------- */

function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1.1fr_1fr] md:gap-12">
      <div className="flex flex-col gap-4 md:gap-6">
        {text(c, "eyebrow") && <span className="text-[13px] font-semibold md:text-[15px]" style={muted}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(40px,7.4vw,92px)] leading-[1]">{text(c, "headline", "Everything you need, delivered.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
        <div className="flex flex-wrap gap-2.5">
          <a href={pageHref(site, "shop", "#shop")} className="an-btn flex min-h-[52px] items-center rounded-full px-7 text-base font-bold no-underline md:min-h-[58px]" style={accentBg}>
            {text(c, "primaryLabel", "Shop now")} ↗
          </a>
          <a href={pageHref(site, "delivery", "#how")} className="flex min-h-[52px] items-center rounded-full border-[1.5px] px-[26px] font-semibold no-underline md:min-h-[58px]" style={lineBorder}>
            {text(c, "secondaryLabel", "How to order")}
          </a>
        </div>
      </div>
      <Photo src={c.photo} label="your best products" className="aspect-[4/3] w-full rounded-[24px] md:aspect-[4/5] md:rounded-[36px]" />
    </div>
  );
}

function HeroBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="relative flex min-h-[460px] items-end overflow-hidden rounded-[24px] md:min-h-[600px] md:rounded-[36px]">
      <Photo src={c.photo} label="your best products" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.1) 0%, rgba(0,0,0,.72) 100%)" }} />
      <div className="relative flex w-full flex-col gap-4 p-6 text-white md:gap-5 md:p-12">
        {text(c, "eyebrow") && <span className="text-[13px] font-semibold opacity-85 md:text-[15px]">{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 max-w-[900px] text-[clamp(38px,7vw,88px)] leading-[1]">{text(c, "headline", "Everything you need, delivered.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.6] opacity-90 md:text-xl">{text(c, "intro")}</p>
        <div className="flex flex-wrap gap-2.5">
          <a href={pageHref(site, "shop", "#shop")} className="an-btn flex min-h-[52px] items-center rounded-full px-7 font-bold no-underline" style={accentBg}>
            {text(c, "primaryLabel", "Shop now")} ↗
          </a>
          <a href={pageHref(site, "delivery", "#how")} className="flex min-h-[52px] items-center rounded-full border-[1.5px] border-white/60 px-[26px] font-semibold no-underline">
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
      <Photo src={c.photo} label="your shop" className="aspect-[4/3] w-full rounded-[24px] md:rounded-[32px]" />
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
        {reach && (
          <div className="flex flex-col gap-2.5">
            <a href={reach} className="an-btn flex min-h-14 items-center justify-center rounded-full text-base font-bold no-underline" style={accentBg}>{text(c, "buttonLabel", "Chat with us")} ↗</a>
            {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
          </div>
        )}
      </div>
      <div className="an-ph flex-col gap-3 rounded-[24px] md:rounded-[32px]" style={{ height: "clamp(240px, 42vw, 520px)" }}>
        <span>{address ?? "Your address will show here"}</span>
        {address && (
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} className="rounded-full px-5 py-2.5 text-sm font-bold no-underline" style={accentBg} target="_blank" rel="noopener noreferrer">
            Open in Maps ↗
          </a>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <footer className="mt-14 border-t pt-8 md:mt-24 md:pt-12" style={lineBorder}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:gap-8">
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><span className="block size-3 rounded-full" style={{ background: "var(--an-act)" }} />{site.title}</span>
          {site.tagline && <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{site.tagline}</p>}
        </div>
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>PAGES</strong>
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </div>
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>FOLLOW</strong>
          {site.social.length === 0 && <span style={muted}>—</span>}
          {site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
        </div>
        <div className="col-span-2 flex flex-col gap-3 text-[15px] md:col-span-1">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>CONTACT</strong>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
        </div>
      </div>
      <div className="an-wrap mt-8 flex justify-between pb-8 text-[13px]" style={muted}>
        <span>© {site.title}</span>
        <a href="https://rezlify.com" className="no-underline">Website by Rezlify</a>
      </div>
    </footer>
  );
}
