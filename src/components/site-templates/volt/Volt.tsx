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
import "./volt.css";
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
import { HeroShell } from "./HeroShell";
import { Reviews } from "./Reviews";
import { voltVars } from "./theme";

const archivo = localFont({
  src: "../../../app/fonts/Archivo-latin-wdth-variable.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  display: "swap",
});

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;
const ghost = { background: "var(--an-bg)", borderColor: "var(--an-line)" } as const;
const pad = "pt-[64px] md:pt-[120px]";

/** Volt: a bold, modern website for trades and services. Draws one page of a published site. */
export function Volt({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const noMarquee = page.sections.some((s) => !isOn(s, "marquee"));

  return (
    <div className={cn("an-root vt-root", archivo.variable, still && "an-still vt-still", noMarquee && "vt-nomarquee")} style={voltVars(site) as React.CSSProperties}>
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

/** The last word of a heading in the main colour: on dark as coloured text, on light as a highlighted chip. */
function Hl({ title, site }: { title: string; site: PublishedSite }) {
  const words = title.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : null;
  if (!last) return <>{title}</>;
  return (
    <>
      {words.join(" ")}{" "}
      {site.mode === "light" ? (
        <span className="rounded-[.14em] px-[.1em]" style={accentBg}>{last}</span>
      ) : (
        <span style={{ color: "var(--an-btn)" }}>{last}</span>
      )}
    </>
  );
}

function Logo({ site }: { site: PublishedSite }) {
  return (
    <span className="an-big flex items-center gap-2.5 text-[22px] leading-none md:text-2xl" style={{ fontWeight: 800 }}>
      <SiteMark site={site}>
        <span className="flex size-9 items-center justify-center rounded-xl text-lg" style={accentBg} aria-hidden="true">✦</span>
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
    <a key={p.key} href={p.href} {...ext(p)} className={`flex items-center whitespace-nowrap rounded-full no-underline ${extra}`} style={p.current ? { background: "var(--an-card2)" } : muted} aria-current={p.current ? "page" : undefined}>
      {p.label}
    </a>
  );
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Get a quote" fallbackHref={quote} className="hr-btn min-h-11 gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold md:min-h-12 md:px-[22px] md:text-base" filled={accentBg} />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Get a quote" fallbackHref={quote} className="hr-btn min-h-11 gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold md:min-h-12 md:px-[22px] md:text-base" filled={accentBg} />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-pillbar", look.className)} {...look.attrs} style={look.style}>
      <header className="nv-pill mt-3 flex items-center justify-between gap-3 rounded-full border py-2 pl-4 pr-2 md:mt-5 md:gap-5 md:py-2.5 md:pl-6 md:pr-2.5" style={cardStyle}>
        <Link href={slugHref(site, "")} className="no-underline"><Logo site={site} /></Link>
        <nav aria-label="Pages" className="hidden gap-1.5 text-[15px] font-medium md:flex">
          {menu.map((p) => link(p, "min-h-11 px-4"))}
        </nav>
        <div className="flex items-center gap-2">
          <BasketButton />
          <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
          <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
        </div>
      </header>
      <nav aria-label="Pages" className={`vt-navrow -mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3 text-sm font-medium md:hidden${mm !== "strip" ? " max-md:hidden" : ""}`}>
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

function Heading({ title, site, intro, link }: { title: string; site: PublishedSite; intro?: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-col gap-3 md:mb-6 md:flex-row md:items-end md:justify-between md:gap-5 md:px-2">
      <h2 className="an-big m-0 max-w-[760px] text-[clamp(38px,6.2vw,80px)] leading-[.95]"><Hl title={title} site={site} /></h2>
      {link ? (
        <a href={link.href} className="flex min-h-12 items-center self-start rounded-full border px-[22px] font-semibold no-underline md:self-auto" style={lineBorder}>{link.label} ↗</a>
      ) : intro ? (
        <p className="m-0 max-w-[380px] text-base leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>
      ) : null}
    </div>
  );
}

const ICONS = [
  <path key="a" d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  <path key="b" d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
  <g key="c"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></g>,
  <path key="d" d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z" />,
];

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const quote = pageHref(site, "quote", "#quote");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-4" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  if (section.type === "rsvp" || section.type === "form") return <SignupSection section={section} site={site} />;

  switch (section.type) {
    case "hero":
      return <Hero section={section} site={site} />;

    case "text": {
      const words = items<{ word?: string }>(c).map((w) => String(w.word ?? "")).filter(Boolean);
      if (words.length === 0) {
        const body = text(c, "text");
        return body ? wrap(<p className="an-big m-0 max-w-[1000px] text-[28px] leading-[1.15] md:text-[clamp(28px,4.4vw,56px)]">{body}</p>) : null;
      }
      const run = (k: string) => words.map((w, i) => (
        <span key={`${k}${i}`} className="flex items-center gap-6 md:gap-10">
          <span style={i % 2 ? { color: "var(--an-card2)" } : undefined}>{w}</span>
          <span style={{ color: "var(--an-btn)" }} aria-hidden="true">✦</span>
        </span>
      ));
      return (
        <div aria-hidden="true" className="-mx-3 mt-4 overflow-hidden border-y py-4 md:-mx-6 md:mt-4 md:py-[22px]" style={lineBorder}>
          <div className="vt-mq an-big flex w-max gap-6 whitespace-nowrap text-[34px] md:gap-10 md:text-[56px]" style={{ fontWeight: 700 }}>
            {run("a")}{run("b")}
          </div>
        </div>
      );
    }

    case "pricing": {
      const rows = items<{ name?: string; text?: string; price?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "What we do")} site={site} link={{ href: pageHref(site, "services", "#services"), label: text(c, "buttonLabel", "All services") }} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
            {rows.map((r, i) => {
              const hot = i === 0;
              return (
                <article key={i} className="vt-lift an-rv flex min-h-[260px] flex-col justify-between gap-8 rounded-[24px] border p-6 md:min-h-[320px] md:rounded-[28px] md:p-7" style={hot ? { ...accentBg, borderColor: "var(--an-btn)" } : cardStyle}>
                  <span className="flex size-[52px] items-center justify-center rounded-2xl" style={hot ? { background: "var(--an-btnt)" } : { background: "var(--an-card2)" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={hot ? "var(--an-btn)" : "var(--an-act)"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[i % ICONS.length]}</svg>
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="an-big m-0 text-2xl leading-[1.05] md:text-[30px]" style={{ fontWeight: 700 }}>{r.name}</h3>
                    {r.text && <p className="m-0 text-[15px] leading-[1.5]" style={hot ? { opacity: 0.8 } : muted}>{r.text}</p>}
                    {r.price && <strong className="mt-1 text-[15px]">{r.price}</strong>}
                  </div>
                </article>
              );
            })}
          </div>
        </>,
        "services",
      );
    }

    case "about": {
      const body = text(c, "text");
      const parts = body.split(/(?<=[.!?])\s+/).filter(Boolean);
      const lead = parts.length > 1 ? parts.slice(0, -1).join(" ") : body;
      const tail = parts.length > 1 ? parts[parts.length - 1] : "";
      return wrap(
        <div className="grid items-center gap-7 md:grid-cols-[5fr_7fr] md:gap-14">
          <Photo src={c.photo} label="you and your team" className="an-rv h-[300px] rounded-[24px] md:h-[520px] md:rounded-[32px]" />
          <div className="flex flex-col gap-5 md:gap-7">
            <span className="text-[15px]" style={muted}>{text(c, "eyebrow", "About us")}</span>
            <p className="an-big m-0 text-[28px] leading-[1.15] md:text-[clamp(30px,3.7vw,46px)]" style={{ fontWeight: 500, letterSpacing: "-0.025em" }}>
              {lead}{tail && <> <span style={{ color: site.mode === "light" ? "var(--an-act)" : "var(--an-btn)" }}>{tail}</span></>}
            </p>
            {text(c, "buttonLabel") && <a href={pageHref(site, "about", "#about")} className="flex min-h-12 items-center self-start rounded-full border px-[22px] font-semibold no-underline" style={lineBorder}>{text(c, "buttonLabel")} ↗</a>}
          </div>
        </div>,
        "about",
      );
    }

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <div className="grid items-start gap-6 md:grid-cols-[5fr_7fr] md:gap-14">
          <div className="flex flex-col gap-4 md:sticky md:top-6 md:p-2">
            <h2 className="an-big m-0 text-[clamp(38px,6.2vw,80px)] leading-[.95]"><Hl title={text(c, "title", "Done in three steps")} site={site} /></h2>
            {text(c, "intro") && <p className="m-0 max-w-[380px] text-base leading-[1.6] md:text-[17px]" style={muted}>{text(c, "intro")}</p>}
          </div>
          <ol className="m-0 flex list-none flex-col gap-3 p-0 md:gap-4">
            {steps.map((s, i) => {
              const last = i === steps.length - 1 && steps.length > 1;
              return (
                <li key={i} className="an-rv grid grid-cols-[72px_1fr] items-center gap-4 rounded-[24px] border p-5 md:grid-cols-[120px_1fr] md:gap-6 md:rounded-[28px] md:p-9" style={last ? { ...accentBg, borderColor: "var(--an-btn)" } : cardStyle}>
                  <span className="an-big text-[56px] leading-[.8] md:text-[96px]" style={last ? undefined : { color: site.mode === "light" ? "var(--an-act)" : "var(--an-btn)" }}>{String(i + 1).padStart(2, "0")}</span>
                  <div className="flex flex-col gap-2">
                    <h3 className="an-big m-0 text-[22px] md:text-[32px]" style={{ fontWeight: 700, letterSpacing: "-0.02em" }}>{s.title}</h3>
                    <p className="m-0 text-[15px] leading-[1.55] md:text-base" style={last ? { opacity: 0.8 } : muted}>{s.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>,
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
          <Heading title={text(c, "title", "Recent work")} site={site} link={text(c, "buttonLabel") ? { href: pageHref(site, "work", "#work"), label: text(c, "buttonLabel") } : undefined} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
            {work.slice(0, 6).map((w, i) => (
              <figure key={i} className="vt-zoom an-rv relative m-0 rounded-[24px] md:rounded-[32px]">
                <Photo src={w.photo} label="a finished job" className="h-[320px] md:h-[480px]" />
                {(w.title || w.place) && (
                  <figcaption className="absolute inset-x-3.5 bottom-3.5 flex justify-between gap-2.5 rounded-[18px] px-[18px] py-3.5 text-[15px]" style={{ background: "var(--an-bg)" }}>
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
        <div className="an-rv grid items-center gap-7 rounded-[24px] p-6 md:grid-cols-[1fr_2fr] md:gap-12 md:rounded-[32px] md:p-14" style={{ background: "var(--an-tx)", color: "var(--an-bg)" }}>
          <div className="flex flex-col gap-3.5">
            <span className="flex items-center gap-2 text-sm font-semibold"><span aria-hidden="true">✓</span>{text(c, "badge", "Verified Rezlify reviews")}</span>
            <h2 className="an-big m-0 text-[36px] leading-[.95] md:text-[56px]">{text(c, "title", "What customers say")}</h2>
            {text(c, "intro") && <p className="m-0 text-[15px] leading-[1.55] opacity-75">{text(c, "intro")}</p>}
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
          <h2 className="an-big an-rv m-0 text-[clamp(38px,6.2vw,80px)] leading-[.95]">{text(c, "title", "Questions people ask")}</h2>
          <div className="border-t" style={lineBorder}>
            {faqs.map((f, i) => (
              <details key={i} open={i === 0} className="border-b" style={lineBorder}>
                <summary className="flex min-h-[72px] cursor-pointer items-center justify-between gap-4 text-lg font-semibold md:min-h-[76px] md:text-xl">
                  <span>{f.q}</span>
                  <span className="vt-plus flex size-10 flex-none items-center justify-center rounded-full text-[22px]" style={{ background: "var(--an-card2)", color: site.mode === "light" ? "var(--an-act)" : "var(--an-btn)" }} aria-hidden="true">+</span>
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
        <div className="an-rv grid gap-8 rounded-[24px] border p-5 md:grid-cols-2 md:gap-14 md:rounded-[32px] md:p-14" style={cardStyle}>
          <div className="flex flex-col justify-between gap-8 md:gap-10">
            <div className="flex flex-col gap-4">
              <h2 className="an-big m-0 text-[clamp(44px,6.8vw,84px)] leading-[.92]"><Hl title={text(c, "title", "Tell us what you need.")} site={site} /></h2>
              <p className="m-0 max-w-[440px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro", "We reply with a price. No account needed.")}</p>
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
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send request")} thanks={text(c, "thanks", "Thank you. We will reply with a price shortly.")} note={text(c, "note", "No account needed.")} service="Quote request" messagePlaceholder="What do you need?" />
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
          <Heading title={text(c, "title", "Meet the team")} site={site} intro={text(c, "intro")} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {people.map((p, i) => (
              <div key={i} className="vt-zoom an-rv rounded-[24px] border md:rounded-[28px]" style={cardStyle}>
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
          <Heading title={text(c, "title", "Shop")} site={site} intro={text(c, "intro")} />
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
  const badge = text(c, "badge");
  const trust = text(c, "trustLabel");
  const priceTitle = text(c, "priceTitle");
  const still = !isOn(section, "animations");

  return (
    <HeroShell still={still}>
      <div className="grid gap-8 md:min-h-[640px] md:grid-cols-[1.25fr_.75fr] md:gap-12">
        <div className="flex flex-col justify-between gap-8 md:gap-10">
          {badge && (
            <span className="flex items-center gap-2.5 self-start rounded-full border px-4 py-2 text-sm" style={{ ...ghost, color: "var(--an-mu)" }}>
              <span className="size-2 rounded-full" style={{ background: "var(--an-btn)", boxShadow: "0 0 0 4px color-mix(in srgb, var(--an-btn) 20%, transparent)" }} aria-hidden="true" />
              {badge}
            </span>
          )}
          <div className="flex flex-col gap-6 md:gap-7">
            <h1 className="an-big m-0 text-[clamp(52px,10.4vw,128px)] leading-[.9]"><Hl title={text(c, "title", "Work that just works.")} site={site} /></h1>
            <p className="m-0 max-w-[480px] text-base leading-[1.6] md:text-[19px]" style={muted}>{text(c, "intro")}</p>
            <div className="flex flex-wrap gap-3">
              <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Get a free quote" fallbackHref={quote} className="min-h-[54px] gap-2.5 rounded-full px-7 text-base font-semibold md:min-h-[58px] md:px-[30px]" filled={accentBg} />
              <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Message us" fallbackHref={message} defaultLook="outline" arrow={false} className="min-h-[54px] gap-2.5 rounded-full px-6 text-base font-semibold md:min-h-[58px] md:px-[26px]" outline={ghost} />
            </div>
          </div>
        </div>
        <div className="relative flex flex-col gap-3 md:block">
          <Photo src={c.photo} label="you at work" className="h-[320px] rounded-[24px] md:absolute md:inset-0 md:h-full md:rounded-[28px]" />
          {trust && (
            <div className="flex items-center gap-2.5 self-start rounded-[18px] px-4 py-3 text-sm font-semibold md:absolute md:left-[-36px] md:top-6 md:-rotate-[4deg]" style={{ background: "var(--an-tx)", color: "var(--an-bg)", boxShadow: "0 20px 40px rgba(0,0,0,.35)" }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
              {trust}
            </div>
          )}
          {priceTitle && (
            <div className="flex items-center gap-4 rounded-[22px] px-5 py-[18px] md:absolute md:bottom-7 md:left-[-48px] md:right-7 md:rotate-2" style={{ ...accentBg, boxShadow: "0 24px 50px rgba(0,0,0,.4)" }}>
              <span className="an-big text-[40px] leading-none md:text-[44px]" style={{ color: "inherit" }}>₦</span>
              <span className="flex flex-col gap-0.5">
                <strong className="text-base">{priceTitle}</strong>
                <span className="text-sm opacity-75">{text(c, "priceText")}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </HeroShell>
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
        <h2 className="an-big an-rv m-0 text-[clamp(44px,6.8vw,84px)] leading-[.92]"><Hl title={text(c, "title", "Find us.")} site={site} /></h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="min-h-[54px] self-start rounded-full px-[26px] font-semibold" filled={accentBg} />}
      </div>
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email, address, hours } = site.contact;
  const quote = pageHref(site, "quote", "#quote");
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);
  const dark = "#0B0C0E";

  return (
    <footer className="mt-[64px] overflow-hidden rounded-t-[28px] px-5 pt-10 md:mt-[120px] md:rounded-t-[40px] md:px-12 md:pt-[72px]" style={{ ...accentBg, ...ft.style }}>
      <div className="mx-auto flex max-w-[1232px] flex-col gap-10 md:gap-14">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end md:gap-8">
          <h2 className="an-big m-0 max-w-[720px] text-[clamp(40px,7vw,96px)] leading-[.92]">Need something done? Let’s talk.</h2>
          <div className="flex flex-wrap gap-3">
            <a href={quote} className="flex min-h-14 items-center gap-2.5 rounded-full px-7 text-[17px] font-semibold no-underline" style={{ background: ft.custom ? ft.ink : dark, color: ft.custom ? ft.paper : "var(--an-btn)" }}>Get a free quote ↗</a>
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex min-h-14 items-center rounded-full border-2 px-7 text-[17px] font-semibold no-underline" style={{ borderColor: "currentColor" }}>Call us</a>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 border-t-2 pt-8 text-base md:grid-cols-[repeat(var(--fc),1fr)] md:gap-8" style={{ borderColor: "currentColor", ...ft.cols(Number(ft.showMenu) + Number(ft.showSocial) + 2 * Number(ft.showContact)) }}>
          {ft.showMenu && (
          <div className="flex flex-col gap-1.5">
            <strong className="text-[13px] uppercase tracking-[.08em]">Pages</strong>
            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="flex min-h-9 items-center no-underline">{p.title}</a>)}
            {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="flex min-h-9 items-center no-underline">Check an order</a>}
          </div>
          )}
          {ft.showSocial && (
          <div className="flex flex-col gap-3.5">
            <strong className="text-[13px] uppercase tracking-[.08em]">Follow</strong>
            {site.social.length === 0 && <span>—</span>}
            {site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
          </div>
          )}
          {ft.showContact && (
          <div className="flex flex-col gap-3.5">
            <strong className="text-[13px] uppercase tracking-[.08em]">Visit</strong>
            {address && <span>{address}</span>}
            {hours && <span>{hours}</span>}
          </div>
          )}
          {ft.showContact && (
          <div className="flex flex-col gap-3.5">
            <strong className="text-[13px] uppercase tracking-[.08em]">Contact</strong>
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
            {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
          </div>
          )}
        </div>
        {ft.links.length > 0 && <FooterLinks links={ft.links} wrap={false} />}
        <div className="flex flex-wrap justify-between gap-4 text-sm font-medium">
          <span>{ft.copyright}</span>
          {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
        </div>
        <div aria-hidden="true" className="an-big mb-[-14px] select-none whitespace-nowrap text-center text-[clamp(110px,28vw,360px)] leading-[.72] md:mb-[-40px]" style={{ letterSpacing: "-0.07em" }}>
          {site.title.split(" ")[0].toLowerCase()}
        </div>
      </div>
    </footer>
  );
}
