import localFont from "next/font/local";
import { ProductGrid } from "../shared/ProductGrid";
import { footerOf, FooterLinks } from "../shared/footer";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { ContactBand, SectionBand } from "../shared/band";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./grace.css";
import { isOn, items, pageHref, safeUrl, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { MapBox } from "../shared/MapBox";
import { SiteMark } from "../shared/SiteMark";
import { PrayerForm } from "./PrayerForm";
import { Sermons } from "./Sermons";
import { graceVars } from "./theme";

// Archivo (width axis not used here: Grace's headlines are round and friendly). Kept in the project, no Google Fonts at build.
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
const pad = "pt-[72px] md:pt-[130px]";

/** Grace: a warm, rounded church website. Draws one page of a published site. */
export function Grace({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const heroAt = page.sections.findIndex((s) => s.type === "hero");
  // The service times that follow the welcome picture sit on top of it, as in the design.
  const absorbed = heroAt >= 0 && page.sections[heroAt + 1]?.type === "services" ? page.sections[heroAt + 1] : null;

  return (
    <div className={cn("an-root gr-root", archivo.variable, still && "an-still gr-still")} style={graceVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <div className="an-wrap">
          <Header site={site} page={page} />
          {lookup ? (
            <OrderLookup site={site.name} enabled={!site.basePath} />
          ) : product ? (
            <ProductPage site={site} product={product} />
          ) : (
            page.sections
              .filter((s) => s !== absorbed)
              .map((section) => <Section key={section.id} section={section} site={site} page={page} times={section.type === "hero" ? absorbed : null} first={section === page.sections[0]} />)
          )}
        </div>
        <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- pieces --------------------------------- */

function Logo({ site }: { site: PublishedSite }) {
  return (
    <span className="an-big flex items-center gap-2 text-[22px] leading-none md:text-[26px]">
      <SiteMark site={site}>
        <span className="relative flex size-[29px] items-center justify-center rounded-full border-2" style={{ borderColor: "var(--an-act)" }} aria-hidden="true">
          <span className="absolute h-4 w-0.5" style={{ background: "var(--an-act)" }} />
          <span className="absolute top-[42%] h-0.5 w-2.5" style={{ background: "var(--an-act)" }} />
        </span>
      </SiteMark>
    </span>
  );
}

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  return (
    <header className="flex items-center justify-between gap-3 py-3.5 md:grid md:grid-cols-[1fr_auto_1fr] md:py-5">
      <Link href={slugHref(site, "")} className="no-underline"><Logo site={site} /></Link>
      <nav aria-label="Pages" className="hidden gap-0.5 text-[15px] font-medium md:flex">
        {menu.map((p) => (
          <a key={p.key} href={slugHref(site, p.slug)} className="flex min-h-11 items-center px-4 no-underline" style={p.key === page.key ? undefined : muted} aria-current={p.key === page.key ? "page" : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-2">
        <BasketButton />
        <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Join live" fallbackHref={pageHref(site, "messages", "#watch")} className="min-h-[44px] gap-2.5 whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-5 md:text-[15px]" filled={accentBg} />
      </div>
    </header>
  );
}

/** A photo from the owner, or a placeholder where theirs will go. */
function Photo({ src, label, className, quiet }: { src?: unknown; label: string; className?: string; quiet?: boolean }) {
  const url = safeUrl(src);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" /> : quiet ? null : <span>Photo</span>}
    </div>
  );
}

/** The owner's words with the last one in italic accent, as the design does. */
function Italic({ title }: { title: string }) {
  const words = title.trim().split(" ");
  const last = words.length > 1 ? words.pop() : null;
  return last ? <>{words.join(" ")} <em>{last}</em></> : <>{title}</>;
}

function Heading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="an-rv mb-6 flex flex-col gap-2.5 md:mb-10 md:flex-row md:items-end md:justify-between md:gap-8">
      <h2 className="an-big m-0 text-[clamp(38px,6.4vw,72px)] leading-[1.02]"><Italic title={title} /></h2>
      {intro && <p className="m-0 max-w-[360px] text-base leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
    </div>
  );
}

const Arrow = () => (
  <span className="flex size-[38px] flex-none items-center justify-center rounded-full" style={accentBg} aria-hidden="true">↗</span>
);

function Section({ section, site, page, times, first }: { section: PublishedSection; site: PublishedSite; page: PublishedPage; times: PublishedSection | null; first: boolean }): ReactNode {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-2 md:pt-4" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  switch (section.type) {
    case "hero":
      return <Hero section={section} site={site} times={times} />;

    case "about":
      return wrap(<Welcome c={c} />, "about");

    case "services": {
      const rows = items<{ label?: string; value?: string }>(c);
      return wrap(
        <div className="grid gap-3.5 md:grid-cols-3">
          {rows.map((r, i) => (
            <div key={i} className="an-rv flex items-center justify-between gap-3 rounded-[20px] border p-5 md:px-6" style={cardStyle}>
              <div>
                <div className="text-xs font-bold tracking-[.08em]" style={{ color: "var(--an-act)" }}>{String(r.label ?? "").toUpperCase()}</div>
                <div className="an-big mt-1 text-2xl md:text-[26px]">{r.value}</div>
              </div>
              <Arrow />
            </div>
          ))}
        </div>,
      );
    }

    case "sermons": {
      const list = items<{ title?: string; speaker?: string; length?: string; date?: string; videoUrl?: string; audioUrl?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Latest sermons")} intro={text(c, "intro", "Watch online or listen on the go.")} />
          <Sermons list={list} allHref={pageHref(site, "messages", "#watch")} hasPhoto={Boolean(safeUrl(c.photo))} photo={<Photo src={c.photo} label="sermon video" quiet className="h-full w-full" />} />
        </>,
        "watch",
      );
    }

    case "ministries": {
      const groups = items<{ name?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Find your place")} intro={text(c, "intro", "There is a group for everyone.")} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-[18px]">
            {groups.map((g, i) => (
              <a key={i} href={visit} className="gr-card an-rv relative block overflow-hidden rounded-[20px] no-underline md:rounded-[26px]" title={g.text}>
                <Photo src={g.photo} label={g.name ?? "group"} className="h-[190px] md:h-[300px]" />
                <div aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 45%, rgba(5,10,25,.88))" }} />
                <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between text-white md:inset-x-5 md:bottom-[18px]">
                  <span className="an-big text-[22px] leading-none md:text-[30px]">{g.name}</span>
                  <Arrow />
                </div>
              </a>
            ))}
          </div>
        </>,
        "groups",
      );
    }

    case "events": {
      const events = items<{ day?: string; month?: string; name?: string; time?: string; place?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Coming up")} intro={text(c, "intro")} />
          <div className="border-b" style={lineBorder}>
            {events.map((e, i) => (
              <a key={i} href={visit} className="gr-row an-rv grid grid-cols-[72px_1fr] items-center gap-4 rounded-[14px] border-t px-2 py-4 no-underline md:grid-cols-[110px_1fr_auto] md:gap-7 md:px-4 md:py-6" style={lineBorder}>
                <div className="rounded-2xl border-[1.5px] py-2.5 text-center" style={{ borderColor: "var(--an-act)" }}>
                  <div className="an-big text-[30px] leading-none md:text-[40px]">{e.day}</div>
                  <div className="text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{e.month}</div>
                </div>
                <div>
                  <h3 className="an-big m-0 text-[22px] leading-tight md:text-[32px]">{e.name}</h3>
                  <div className="mt-1 text-sm" style={muted}>{[e.time, e.place].filter(Boolean).join(" · ")}</div>
                </div>
                <span className="col-span-2 flex min-h-12 items-center justify-center rounded-full border-[1.5px] px-[22px] font-semibold md:col-span-1" style={lineBorder}>{text(c, "remindLabel", "Remind me")}</span>
              </a>
            ))}
          </div>
        </>,
        "events",
      );
    }

    case "give": {
      const cards = items<{ title?: string; text?: string }>(c);
      const href = safeUrl(c.giveLink) ?? visit;
      return wrap(
        <div className="an-rv flex flex-col gap-6 rounded-[28px] border p-6 text-white md:gap-8 md:rounded-[40px] md:p-14" style={{ background: "linear-gradient(135deg, #1D4ED8, #0B1730)", borderColor: "rgba(255,255,255,.15)" }}>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-8">
            <h2 className="an-big m-0 text-[clamp(44px,7vw,84px)] leading-none"><Italic title={text(c, "title", "Give cheerfully.")} /></h2>
            <p className="m-0 max-w-[380px] text-base leading-[1.6] opacity-85 md:text-[17px]">{text(c, "text")}</p>
          </div>
          {cards.length > 0 && (
            <div className="grid gap-3.5 md:grid-cols-3 md:gap-4">
              {cards.map((g, i) => (
                <div key={i} className="flex flex-col gap-2.5 rounded-[22px] border p-5 md:p-6" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.22)" }}>
                  <strong className="an-big text-2xl md:text-[28px]">{g.title}</strong>
                  <span className="text-sm opacity-80">{g.text}</span>
                </div>
              ))}
            </div>
          )}
          <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Give now" fallbackHref={href} className="min-h-[58px] self-start rounded-full px-[30px] text-base font-extrabold" filled={{ background: "#F2C14E", color: "#0B1730" }} />
        </div>,
        "give",
      );
    }

    case "booking":
      return wrap(
        <div className="grid items-center gap-6 md:grid-cols-2 md:gap-14">
          <div className="flex flex-col gap-4">
            <h2 className="an-big an-rv m-0 text-[clamp(38px,6.4vw,72px)] leading-[1.02]"><Italic title={text(c, "title", "How can we pray for you?")} /></h2>
            <p className="m-0 max-w-[420px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro")}</p>
          </div>
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send request")} thanks={text(c, "thanks", "Thank you. We are praying for you.")} note={text(c, "note", "No account needed.")} />
        </div>,
        "prayer",
      );

    case "reviews": {
      const stories = items<{ name?: string; text?: string; role?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Their stories")} />
          <div className="grid gap-3.5 md:grid-cols-3 md:gap-4">
            {stories.map((s, i) => (
              <figure key={i} className="an-rv m-0 flex flex-col gap-3.5 rounded-[24px] border p-6 md:rounded-[28px] md:p-[30px]" style={cardStyle}>
                <span className="font-serif text-[54px] leading-[.6]" style={{ color: "var(--an-act)" }} aria-hidden="true">“</span>
                <blockquote className="m-0 text-[17px] font-medium leading-[1.6] md:text-[19px]">{s.text}</blockquote>
                <figcaption className="flex items-center gap-3 text-sm" style={muted}>
                  <Photo src={s.photo} label={s.name ?? "member"} quiet className="size-12 flex-none rounded-full" />
                  <span><strong style={{ color: "var(--an-tx)" }}>{s.name}</strong>{s.role ? ` · ${s.role}` : ""}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </>,
      );
    }

    case "faq":
      return wrap(<GraceFaq c={c} />);

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "visit");

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null];
      return wrap(
        <>
          <Heading title={text(c, "title", "Life at church")} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3.5">
            {shown.map((p, i) => (
              <Photo key={i} src={p} label="church life" className="gr-card an-rv h-[150px] rounded-[16px] md:h-[300px] md:rounded-[26px]" />
            ))}
          </div>
        </>,
      );
    }

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Your next step")} />
          <div className="grid gap-3 md:grid-cols-3 md:gap-[18px]">
            {steps.map((s, i) => (
              <div key={i} className="an-rv flex flex-col gap-3 rounded-[24px] border p-6 md:min-h-[260px] md:rounded-[28px] md:p-8" style={cardStyle}>
                <span className="an-big text-[56px] leading-[.9]" style={{ color: "var(--an-act)" }}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="an-big m-0 text-[30px] leading-none">{s.title}</h3>
                <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{s.text}</p>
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
      return wrap(<p className="an-rv an-big m-0 max-w-[1000px] text-[28px] leading-[1.15] md:text-[clamp(28px,4.4vw,56px)]">{text(c, "text")}</p>);

    default:
      return null;
  }
}

/* --------------------------------- sections -------------------------------- */

function Hero({ section, site, times }: { section: PublishedSection; site: PublishedSite; times: PublishedSection | null }) {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const rows = times ? items<{ label?: string; value?: string }>(times.content).slice(0, 3) : [];

  return (
    <section id="top" className="pt-2 md:pt-4">
      <div className="an-bleed relative isolate flex min-h-[620px] flex-col justify-between overflow-hidden rounded-[28px] text-center text-white md:min-h-[820px] md:rounded-[40px]">
        <Photo src={c.photo} label="your church worshipping" quiet className="absolute inset-0 -z-20 h-full w-full" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "linear-gradient(180deg, rgba(11,23,48,.55) 0%, rgba(11,23,48,.45) 40%, rgba(11,23,48,.9) 100%)" }} />

        <div className="flex flex-col items-center px-5 pt-14 md:px-10 md:pt-[110px]">
          {text(c, "eyebrow") && <span className="inline-flex rounded-full border px-3.5 py-2 text-[13px] font-semibold" style={{ background: "rgba(255,255,255,.14)", borderColor: "rgba(255,255,255,.28)" }}>{text(c, "eyebrow")}</span>}
          <h1 className="an-big mx-auto mb-0 mt-5 max-w-[1000px] text-[clamp(52px,10.4vw,128px)] leading-none md:mt-6">
            {text(c, "headlineStart", "A place to")} <em>{text(c, "headlineEnd", "belong.")}</em>
          </h1>
          <p className="mx-auto mb-0 mt-5 max-w-[560px] text-base leading-[1.6] opacity-90 md:mt-[22px] md:text-xl">{text(c, "intro")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5 md:mt-7">
            <a href={visit} className="an-btn flex min-h-[54px] items-center rounded-full px-7 text-base font-extrabold no-underline md:min-h-[58px]" style={accentBg}>{text(c, "primaryLabel", "Plan your visit")} ↗</a>
            <a href={pageHref(site, "messages", "#watch")} className="flex min-h-[54px] items-center rounded-full border-[1.5px] px-[26px] font-semibold text-white no-underline md:min-h-[58px]" style={{ borderColor: "rgba(255,255,255,.5)" }}>{text(c, "secondaryLabel", "Watch a sermon")}</a>
          </div>
        </div>

        {rows.length > 0 && (
          <div className="mx-auto grid w-full max-w-[1232px] gap-3 px-3.5 pb-3.5 pt-10 text-left md:grid-cols-3 md:gap-3.5 md:px-6 md:pb-6">
            {rows.map((r, i) => (
              <div key={i} className="gr-glass flex items-center justify-between gap-3 rounded-[20px] px-5 py-4 md:px-6 md:py-5">
                <div>
                  <div className="text-xs font-bold tracking-[.08em]" style={{ color: "#F2C14E" }}>{String(r.label ?? "").toUpperCase()}</div>
                  <div className="an-big mt-1 text-[22px] md:text-[26px]">{r.value}</div>
                </div>
                <span className="flex size-[42px] flex-none items-center justify-center rounded-full" style={{ background: "#F2C14E", color: "#0B1730" }} aria-hidden="true">↗</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** "We are glad you are here": the pastor's photo, a welcome, three values and who is speaking. */
function Welcome({ c }: { c: Record<string, unknown> }) {
  const values = items<{ title?: string; text?: string }>(c);
  const name = text(c, "name");
  return (
    <div className="grid items-center gap-8 md:grid-cols-[5fr_6fr] md:gap-16">
      <div className="an-rv relative mb-4 mr-4 md:mb-4 md:mr-4">
        <div aria-hidden="true" className="absolute inset-0 translate-x-4 translate-y-4 rounded-[28px] border-2 md:rounded-[36px]" style={{ borderColor: "var(--an-act)" }} />
        <Photo src={c.photo} label="your pastor" className="relative h-[380px] rounded-[28px] md:h-[600px] md:rounded-[36px]" />
      </div>
      <div className="flex flex-col gap-5 md:gap-[22px]">
        <span className="text-[13px] font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{text(c, "eyebrow", "WELCOME")}</span>
        <h2 className="an-big m-0 text-[clamp(40px,6.4vw,72px)] leading-[1.02]"><Italic title={text(c, "title", "We are glad you are here.")} /></h2>
        <p className="m-0 text-base leading-[1.7] md:text-lg" style={muted}>{text(c, "text")}</p>
        {values.length > 0 && (
          <div className="flex gap-4 md:gap-5">
            {values.map((v, i) => (
              <div key={i} className="flex-1 border-t-2 pt-3" style={{ borderColor: "var(--an-act)" }}>
                <strong className="an-big text-xl md:text-[26px]">{v.title}</strong>
                <div className="mt-1 text-[13px] md:text-sm" style={muted}>{v.text}</div>
              </div>
            ))}
          </div>
        )}
        {name && (
          <div className="flex items-center gap-3.5 pt-2">
            <Photo src={c.photo} label="pastor" quiet className="size-[54px] flex-none rounded-full" />
            <div>
              <strong>{name}</strong>
              <div className="text-sm" style={muted}>{text(c, "role")}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GraceFaq({ c }: { c: Record<string, unknown> }) {
  const faqs = items<{ q?: string; a?: string }>(c);
  return (
    <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-14">
      <h2 className="an-big an-rv mb-6 mt-0 text-[clamp(38px,6.4vw,72px)] leading-[1.02] md:mb-0"><Italic title={text(c, "title", "New here?")} /></h2>
      <div className="flex flex-col gap-3">
        {faqs.map((f, i) => (
          <details key={i} open={i === 0} className="rounded-[22px] border px-5 md:px-6" style={cardStyle}>
            <summary className="flex min-h-[68px] cursor-pointer items-center justify-between gap-3 text-base font-semibold md:min-h-[76px] md:text-[19px]">
              <span>{f.q}</span>
              <span className="gr-plus flex size-9 flex-none items-center justify-center rounded-full text-[22px]" aria-hidden="true">+</span>
            </summary>
            <p className="m-0 max-w-[620px] pb-5 text-base leading-[1.65] md:pb-[22px] md:text-[17px]" style={muted}>{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Visit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Service times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  const directions = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;

  return (
    <div className="grid items-center gap-7 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col gap-[18px]">
        <h2 className="an-big an-rv m-0 text-[clamp(44px,7vw,80px)] leading-none"><Italic title={text(c, "title", "Plan your visit.")} /></h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="min-h-[54px] gap-2.5 rounded-full px-6 font-bold" filled={accentBg} />}
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-[54px] items-center gap-2.5 rounded-full border-[1.5px] px-6 font-semibold no-underline" style={lineBorder}>Message us</a>}
        </div>
        {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
      </div>
      <MapBox address={address} className="rounded-[28px] md:rounded-[36px]" height="clamp(260px, 40vw, 480px)" />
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
    <footer className="mt-[72px] overflow-hidden border-t pt-10 md:mt-[130px] md:pt-14" style={{ ...lineBorder, background: "var(--an-card)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3.5 md:col-span-1">
          <Logo site={site} />
          {ft.tagline && <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{ft.tagline}</p>}
        </div>
        {ft.showMenu && (
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>CHURCH</strong>
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </div>
        )}
        {ft.showSocial && (
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>FOLLOW</strong>
          {site.social.length === 0 && <span style={muted}>—</span>}
          {site.social.map((s) => (
            <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>
          ))}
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
      <div className="an-wrap mt-8 flex justify-between text-[13px] md:mt-11" style={muted}>
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
      <div aria-hidden="true" className="an-big mb-[-10px] mt-5 select-none whitespace-nowrap text-center text-[clamp(90px,26vw,340px)] leading-[.8] md:mb-[-16px] md:mt-6" style={{ color: "var(--an-card2)" }}>
        {site.title.split(" ")[0].toLowerCase()}
      </div>
    </footer>
  );
}

