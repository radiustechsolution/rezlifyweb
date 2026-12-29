import localFont from "next/font/local";
import { SignupSection } from "../shared/SignupSection";
import { ProductGrid } from "../shared/ProductGrid";
import { footerOf, FooterLinks } from "../shared/footer";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { ContactBand, SectionBand } from "../shared/band";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "../shared/gr.css";
import "./aura.css";
import { isOn, items, pageHref, safeUrl, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { ext, navFor } from "../shared/navFor";
import { navLook } from "../hearth/navLook";
import { MobileMenu, type MobileStyle } from "../hearth/MobileMenu";
import type { NavSub } from "../hearth/navItems";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { MapBox } from "../shared/MapBox";
import { SiteMark } from "../shared/SiteMark";
import { PrayerForm } from "../shared/PrayerForm";
import { Reviews } from "../volt/Reviews";
import { AuraHero } from "./AuraHero";
import { auraVars } from "./theme";

const archivo = localFont({
  src: "../../../app/fonts/Archivo-latin-wdth-variable.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  display: "swap",
});

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const pad = "pt-[72px] md:pt-[140px]";

/** Aura: a glassy, glowing website for trades and services. Draws one page of a published site. */
export function Aura({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root au-root", site.mode === "light" && "au-light", archivo.variable, still && "an-still au-still")} style={auraVars(site) as React.CSSProperties}>
      <div className="au-blobs" aria-hidden="true">
        <div className="au-blob au-b1" />
        <div className="au-blob au-b2" />
        <div className="au-blob au-b3" />
        <div className="au-blob au-b4" />
      </div>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <div className="an-wrap flex flex-col">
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

/** The last words of a heading in the glowing gradient. */
function Grad({ title, words = 1 }: { title: string; words?: number }) {
  const all = title.trim().split(/\s+/);
  if (all.length < 2) return <span className="au-grad">{title}</span>;
  const tail = all.splice(-Math.min(words, all.length - 1));
  return (
    <>
      {all.join(" ")} <span className="au-grad">{tail.join(" ")}</span>
    </>
  );
}

function Logo({ site }: { site: PublishedSite }) {
  return (
    <span className="an-big flex items-center gap-2.5 text-[22px] leading-none md:text-2xl" style={{ fontWeight: 600 }}>
      <SiteMark site={site}>
        <span className="au-btn flex size-9 items-center justify-center rounded-xl text-lg" aria-hidden="true">✦</span>
      </SiteMark>
    </span>
  );
}

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu));
  const menu = nav.links;
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const quote = pageHref(site, "quote", "#quote");
  const link = (p: NavSub, extra: string) => (
    <a key={p.key} href={p.href} {...ext(p)} className={`flex items-center whitespace-nowrap rounded-full no-underline ${extra}`} style={p.current ? { background: "color-mix(in srgb, var(--an-bg) 45%, transparent)" } : muted} aria-current={p.current ? "page" : undefined}>
      {p.label}
    </a>
  );
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Get a free quote" fallbackHref={quote} className="hr-btn au-lift min-h-11 gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold md:min-h-12 md:px-[22px] md:text-base" />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Get a free quote" fallbackHref={quote} className="hr-btn au-lift min-h-11 gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold md:min-h-12 md:px-[22px] md:text-base" />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-pillbar", look.className)} {...look.attrs} style={look.style}>
      <header className="nv-pill au-glass mt-3 flex items-center justify-between gap-3 rounded-full py-2 pl-4 pr-2 md:mt-5 md:gap-5 md:py-2.5 md:pl-[22px] md:pr-2.5">
        <Link href={slugHref(site, "")} className="no-underline"><Logo site={site} /></Link>
        <nav aria-label="Pages" className="hidden gap-1 text-[15px] font-medium md:flex">
          {menu.map((p) => link(p, "min-h-11 px-4"))}
        </nav>
        <div className="flex items-center gap-2">
          <BasketButton />
          <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
          <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
        </div>
      </header>
      <nav aria-label="Pages" className={`au-nav -mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3 text-sm font-medium md:hidden${mm !== "strip" ? " max-md:hidden" : ""}`}>
        {menu.map((p) => link(p, "min-h-10 px-3.5"))}
      </nav>
    </div>
  );
}

function Photo({ src, label, className, quiet }: { src?: unknown; label: string; className?: string; quiet?: boolean }) {
  const url = safeUrl(src);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" /> : quiet ? null : <span>Photo</span>}
    </div>
  );
}

function Heading({ title, intro, link }: { title: string; intro?: string; link?: { href: string; label: string } }) {
  return (
    <div className="an-rv mb-7 flex flex-col gap-3 md:mb-10 md:flex-row md:items-end md:justify-between md:gap-8">
      <h2 className="an-big m-0 max-w-[820px] text-[clamp(40px,6.6vw,84px)] leading-[.92]"><Grad title={title} /></h2>
      {link ? (
        <a href={link.href} className="au-glass au-lift flex min-h-[50px] items-center self-start rounded-full px-6 font-semibold no-underline md:self-auto">{link.label} ↗</a>
      ) : intro ? (
        <p className="m-0 max-w-[340px] text-base leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>
      ) : null}
    </div>
  );
}

const ICONS = [
  <path key="a" d="M3 9h18M5 9V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M5 9v6h14V9M8 18v2M16 18v2" />,
  <path key="b" d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
  <path key="c" d="M12 3s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11z" />,
  <g key="d"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></g>,
];

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const quote = pageHref(site, "quote", "#quote");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-6" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  if (section.type === "rsvp" || section.type === "form") return <SignupSection section={section} site={site} />;

  switch (section.type) {
    case "hero":
      return <Hero section={section} site={site} />;

    case "pricing": {
      const rows = items<{ name?: string; text?: string; price?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "What we do")} intro={text(c, "intro", "Every job gets a price before we start.")} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
            {rows.map((r, i) => (
              <article key={i} className="au-glass au-card an-rv flex min-h-[240px] flex-col justify-between gap-12 rounded-[24px] p-6 md:min-h-[260px] md:gap-14 md:rounded-[28px] md:p-7">
                <span className="flex size-[52px] items-center justify-center rounded-2xl" style={{ background: "color-mix(in srgb, var(--an-bg) 45%, transparent)" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--au-g1)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[i % ICONS.length]}</svg>
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="an-big m-0 text-[26px] leading-[1.05] md:text-[30px]" style={{ letterSpacing: "-0.04em" }}>{r.name}</h3>
                  {r.text && <p className="m-0 text-[15px] leading-[1.5]" style={muted}>{r.text}</p>}
                  {r.price && <strong className="mt-1 text-[15px]">{r.price}</strong>}
                </div>
              </article>
            ))}
          </div>
        </>,
        "services",
      );
    }

    case "about": {
      const stats = items<{ value?: string; label?: string }>(c);
      const body = text(c, "text");
      const parts = body.split(/(?<=[.!?])\s+/).filter(Boolean);
      return wrap(
        <div className="flex flex-col gap-8 md:gap-12">
          <p className="an-big m-0 max-w-[1000px] text-[30px] leading-[1.1] md:text-[clamp(32px,4.6vw,60px)]" style={{ fontWeight: 500, letterSpacing: "-0.04em" }}>
            {parts.map((s, i) => (
              <span key={i} className={cn("au-wd", i === parts.length - 1 && parts.length > 1 && "au-grad")}>{s} </span>
            ))}
          </p>
          {stats.length > 0 && (
            <div className="grid gap-3 md:grid-cols-3 md:gap-4">
              {stats.slice(0, 3).map((s, i) => (
                <div key={i} className="au-glass an-rv flex items-baseline justify-between gap-3 rounded-[22px] px-6 py-5 md:rounded-3xl md:px-7 md:py-6">
                  <span className="an-big text-[40px] leading-none md:text-[48px]">{s.value}</span>
                  <span style={muted}>{s.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>,
        "about",
      );
    }

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Done in three steps")} intro={text(c, "intro")} />
          <ol className="m-0 grid list-none gap-3 p-0 md:grid-cols-3 md:gap-4">
            {steps.map((s, i) => (
              <li key={i} className="au-glass an-rv flex flex-col gap-8 rounded-[24px] p-6 md:gap-10 md:rounded-[28px] md:p-8">
                <span className="an-big au-grad text-[64px] leading-[.8] md:text-[72px]">{i + 1}</span>
                <div className="flex flex-col gap-2">
                  <h3 className="an-big m-0 text-[24px] leading-[1.05] md:text-[28px]" style={{ letterSpacing: "-0.03em" }}>{s.title}</h3>
                  <p className="m-0 text-[15px] leading-[1.55]" style={muted}>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </>,
      );
    }

    case "gallery": {
      const work = items<{ title?: string; place?: string; photo?: string }>(c);
      if (work.length === 0) {
        const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
        work.push(...Array.from({ length: 3 }, (_, i) => ({ photo: typeof photos[i] === "string" ? (photos[i] as string) : undefined })));
      }
      return wrap(
        <>
          <Heading title={text(c, "title", "Recent work")} link={text(c, "buttonLabel") ? { href: pageHref(site, "work", "#work"), label: text(c, "buttonLabel") } : undefined} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {work.slice(0, 6).map((w, i) => (
              <figure key={i} className="au-zoom au-card an-rv relative m-0 rounded-[24px] md:rounded-[28px]">
                <Photo src={w.photo} label="a finished job" className="h-[320px] md:h-[380px]" />
                {(w.title || w.place) && (
                  <figcaption className="au-glass absolute inset-x-3.5 bottom-3.5 flex justify-between gap-2.5 rounded-[18px] px-[18px] py-3.5 text-[15px]">
                    <strong className="font-semibold">{w.title}</strong>
                    <span style={muted}>{w.place}</span>
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </>,
        "work",
      );
    }

    case "reviews": {
      const list = items<{ name?: string; text?: string; role?: string }>(c);
      return wrap(
        <div className="au-glass an-rv grid items-center gap-7 rounded-[28px] p-6 md:grid-cols-[1fr_2fr] md:gap-14 md:rounded-[40px] md:p-14">
          <div className="flex flex-col gap-3.5">
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--au-g3)" }}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
              {text(c, "badge", "Verified Rezlify reviews")}
            </span>
            <h2 className="an-big m-0 text-[36px] leading-[.95] md:text-[52px]">{text(c, "title", "What people say")}</h2>
            {text(c, "intro") && <p className="m-0 text-[15px] leading-[1.55]" style={muted}>{text(c, "intro")}</p>}
          </div>
          <Reviews list={list} starColor={typeof c.iconColor === "string" && /^#[0-9a-fA-F]{6}$/.test(c.iconColor) ? c.iconColor : undefined} />
        </div>,
        "reviews",
      );
    }

    case "faq": {
      const faqs = items<{ q?: string; a?: string }>(c);
      return wrap(
        <div className="grid gap-6 md:grid-cols-[5fr_7fr] md:gap-14">
          <h2 className="an-big an-rv m-0 text-[clamp(40px,6.6vw,84px)] leading-[.92]"><Grad title={text(c, "title", "Good to know")} /></h2>
          <div className="flex flex-col gap-2.5">
            {faqs.map((f, i) => (
              <details key={i} open={i === 0} className="au-glass rounded-3xl px-5 md:px-6">
                <summary className="flex min-h-[72px] cursor-pointer items-center justify-between gap-3 text-lg font-semibold md:min-h-20 md:text-xl">
                  <span>{f.q}</span>
                  <span className="au-plus flex size-10 flex-none items-center justify-center rounded-full text-[22px]" aria-hidden="true">+</span>
                </summary>
                <p className="mb-6 mt-0 max-w-[620px] text-base leading-[1.6]" style={muted}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>,
      );
    }

    case "booking": {
      const { phone, whatsapp } = site.contact;
      const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
      const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
      const rows: [string, string, string][] = [];
      if (phone) rows.push(["Call", phone, `tel:${phone.replace(/[^\d+]/g, "")}`]);
      if (wa) rows.push(["Message", "Chat on WhatsApp ↗", wa]);
      return wrap(
        <div className="au-glass an-rv grid gap-8 rounded-[28px] p-5 md:grid-cols-2 md:gap-14 md:rounded-[44px] md:p-14">
          <div className="flex flex-col justify-between gap-8 md:gap-10">
            <div className="flex flex-col gap-4">
              <h2 className="an-big m-0 text-[clamp(46px,7.4vw,92px)] leading-[.9]"><Grad title={text(c, "title", "Tell us what you need.")} words={2} /></h2>
              <p className="m-0 max-w-[420px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro", "We reply with a price. No account needed.")}</p>
            </div>
            {rows.length > 0 && (
              <div className="flex flex-col border-t" style={lineBorder}>
                {rows.map(([label, value, href]) => (
                  <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex min-h-16 items-center justify-between gap-3 border-b text-[17px] no-underline" style={lineBorder}>
                    <span style={muted}>{label}</span>
                    <strong className="font-semibold">{value}</strong>
                  </a>
                ))}
              </div>
            )}
          </div>
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send request")} thanks={text(c, "thanks", "Thank you. We will reply with a price shortly.")} note={text(c, "note", "No account needed.")} service="Quote request" messagePlaceholder="What's the problem?" prefillParam="problem" />
        </div>,
        "quote",
      );
    }

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "contact");

    case "team": {
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Meet the team")} intro={text(c, "intro")} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {people.map((p, i) => (
              <div key={i} className="au-glass au-zoom an-rv rounded-[24px] md:rounded-[28px]">
                <Photo src={p.photo} label="team member" className="h-[300px] md:h-[380px]" />
                <div className="p-5">
                  <strong className="text-xl">{p.name}</strong>
                  <div className="mt-0.5 text-sm" style={muted}>{p.role}</div>
                  {p.text && <p className="mb-0 mt-2.5 text-sm leading-[1.6]" style={muted}>{p.text}</p>}
                </div>
              </div>
            ))}
          </div>
        </>,
      );
    }

    case "products": {
      const { list: all, all: isAll } = productsFor(site, c, section.id);
      const limit = Math.max(1, Math.min(Number(c.count) || 12, 24));
      return wrap(
        <>
          <Heading title={text(c, "title", "Shop")} intro={text(c, "intro")} />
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

    case "text":
      return wrap(<p className="an-rv an-big m-0 max-w-[1000px] text-[28px] leading-[1.12] md:text-[clamp(28px,4.4vw,56px)]">{text(c, "text")}</p>);

    default:
      return null;
  }
}

/* --------------------------------- sections -------------------------------- */

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const quote = pageHref(site, "quote", "#quote");
  const { phone, whatsapp } = site.contact;
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const message = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : quote;

  return (
    <AuraHero
      badge={text(c, "badge")}
      start={text(c, "headlineStart", "Done right.")}
      end={text(c, "headlineEnd", "Done today.")}
      intro={text(c, "intro")}
      primary={<SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Get a free quote" fallbackHref={quote} className="au-lift min-h-[56px] gap-2.5 rounded-full px-7 text-base font-semibold md:min-h-[60px] md:px-8 md:text-[17px]" filled={{ background: "var(--an-tx)", color: "var(--an-bg)" }} />}
      secondary={<SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Message us" fallbackHref={message} defaultLook="outline" arrow={false} className="au-glass au-lift min-h-[56px] gap-2.5 rounded-full px-6 text-base font-semibold md:min-h-[60px] md:px-7 md:text-[17px]" outline={{}} />}
      trust={text(c, "trustLabel")}
      pickerTitle={text(c, "pickerTitle", "What do you need?")}
      pickerButton={text(c, "pickerButton", "Get a price for this")}
      options={items<{ name?: string; text?: string }>(c).filter((o) => o.name)}
      quoteHref={quote}
      photo={<Photo src={c.photo} label="you at work" className="h-full min-h-[300px] w-full md:min-h-[440px]" />}
      still={!isOn(section, "animations")}
    />
  );
}

function Visit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Hours", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const directions = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
  return (
    <div className="grid items-center gap-7 md:grid-cols-2 md:gap-12">
      <MapBox address={address} className="rounded-[24px] md:rounded-[32px]" height="clamp(260px, 40vw, 480px)" />
      <div className="flex flex-col gap-[18px]">
        <h2 className="an-big an-rv m-0 text-[clamp(44px,6.8vw,84px)] leading-[.92]"><Grad title={text(c, "title", "Find us.")} /></h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="au-btn au-lift min-h-[54px] self-start rounded-full px-[26px] font-semibold" filled={{}} />}
      </div>
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email, address, hours } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <footer className="mt-[72px] border-t md:mt-[130px]" style={{ ...lineBorder, background: "color-mix(in srgb, var(--an-card) 80%, transparent)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-8 pb-6 pt-12 md:grid-cols-[1.3fr_1.5fr_1fr_1fr] md:gap-8 md:pt-14">
        <div className="col-span-2 flex max-w-[340px] flex-col gap-3.5 md:col-span-1">
          <Logo site={site} />
          {ft.tagline && <p className="m-0 text-base leading-[1.6]" style={muted}>{ft.tagline}</p>}
        </div>
        {ft.showMenu && (
        <div className="col-span-2 flex flex-col gap-3 text-base md:col-span-1">
          <strong className="text-[13px] uppercase tracking-[.08em]" style={muted}>Pages</strong>
          <div className={menu.length > 5 ? "grid grid-cols-2 gap-x-6 gap-y-3" : "flex flex-col gap-3"}>
            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          </div>
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </div>
        )}
        {(ft.showContact || ft.showSocial) && (
        <div className="flex flex-col gap-3 text-base">
          <strong className="text-[13px] uppercase tracking-[.08em]" style={muted}>Visit</strong>
          {ft.showContact && address && <span>{address}</span>}
          {ft.showContact && hours && <span>{hours}</span>}
          {ft.showSocial && site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
        </div>
        )}
        {ft.showContact && (
        <div className="flex flex-col gap-3 text-base">
          <strong className="text-[13px] uppercase tracking-[.08em]" style={muted}>Contact</strong>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
          <span className="flex items-center gap-2" style={{ color: "var(--au-g3)" }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
            Verified on Rezlify
          </span>
        </div>
        )}
      </div>
      {ft.links.length > 0 && <FooterLinks links={ft.links} />}
      <div className="an-wrap flex flex-wrap justify-between gap-2 border-t py-6 text-sm" style={{ ...lineBorder, ...muted }}>
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
    </footer>
  );
}
