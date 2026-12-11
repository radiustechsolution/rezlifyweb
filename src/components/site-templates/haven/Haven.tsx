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
import "../grace/grace.css";
import "./haven.css";
import { isOn, items, pageHref, safeUrl, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { PrayerForm } from "../grace/PrayerForm";
import { Sermons } from "../grace/Sermons";
import { MapBox } from "../shared/MapBox";
import { SiteMark } from "../shared/SiteMark";
import { havenVars } from "./theme";

// DM Serif Display, kept in the project (no Google Fonts at build).
const serif = localFont({
  src: [
    { path: "../../../app/fonts/dm-serif-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../app/fonts/dm-serif-display-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-dmserif",
  display: "swap",
});

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;
const pad = "pt-[72px] md:pt-[120px]";

/** Haven: a warm, traditional church website. Draws one page of a published site. */
export function Haven({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const heroAt = page.sections.findIndex((s) => s.type === "hero");
  // The service times that follow the welcome sit inside it, as one band.
  const absorbed = heroAt >= 0 && page.sections[heroAt + 1]?.type === "services" ? page.sections[heroAt + 1] : null;

  return (
    <div className={cn("an-root gr-root hv-root", serif.variable, still && "an-still gr-still")} style={havenVars(site) as React.CSSProperties}>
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
              .map((section) => <Section key={section.id} section={section} site={site} times={section.type === "hero" ? absorbed : null} first={section === page.sections[0]} />)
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
    <span className="an-big flex items-center gap-2.5 text-[24px] leading-none md:text-[30px]">
      <SiteMark site={site}>
        <span className="relative flex h-[30px] w-[22px] items-start justify-center rounded-t-full border-2" style={{ borderColor: "var(--an-act)" }} aria-hidden="true">
          <span className="absolute top-[5px] h-[17px] w-0.5" style={{ background: "var(--an-act)" }} />
          <span className="absolute top-[9px] h-0.5 w-2.5" style={{ background: "var(--an-act)" }} />
        </span>
      </SiteMark>
    </span>
  );
}

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  const link = (p: PublishedPage, extra: string) => (
    <a key={p.key} href={slugHref(site, p.slug)} className={cn("flex items-center whitespace-nowrap no-underline", extra)} style={p.key === page.key ? { color: "var(--an-act)" } : muted} aria-current={p.key === page.key ? "page" : undefined}>
      {p.title}
    </a>
  );
  return (
    <header>
      <div className="flex items-center justify-between gap-3 py-3.5 md:grid md:grid-cols-[1fr_auto_1fr] md:py-6">
        <span className="hidden md:block" />
        <Link href={slugHref(site, "")} className="no-underline"><Logo site={site} /></Link>
        <div className="flex items-center justify-end gap-2">
          <BasketButton />
          <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Give" fallbackHref={pageHref(site, "give", "#give")} className="min-h-[42px] whitespace-nowrap rounded-full px-5 text-sm font-semibold md:min-h-[46px] md:text-[15px]" filled={accentBg} />
        </div>
      </div>
      <nav aria-label="Pages" className="hv-nav -mx-1 flex overflow-x-auto border-y text-[15px] font-medium md:justify-center md:gap-3" style={lineBorder}>
        {menu.map((p) => link(p, "min-h-11 px-3.5 md:min-h-12 md:px-5"))}
      </nav>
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

/** The owner's words with the last one in italic accent. */
function Italic({ title }: { title: string }) {
  const words = title.trim().split(" ");
  const last = words.length > 1 ? words.pop() : null;
  return last ? <>{words.join(" ")} <em>{last}</em></> : <>{title}</>;
}

/** A thin rule with a small star in the middle. */
function Rule({ className }: { className?: string }) {
  return <div className={cn("hv-rule text-[13px]", className)} aria-hidden="true">✦</div>;
}

function Heading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="an-rv mx-auto mb-8 flex max-w-[720px] flex-col items-center gap-3.5 text-center md:mb-12">
      <h2 className="an-big m-0 text-[clamp(36px,5.6vw,64px)] leading-[1.06]"><Italic title={title} /></h2>
      {intro && <p className="m-0 max-w-[520px] text-base leading-[1.65] md:text-lg" style={muted}>{intro}</p>}
    </div>
  );
}

function Section({ section, site, times, first }: { section: PublishedSection; site: PublishedSite; times: PublishedSection | null; first: boolean }): ReactNode {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-8 md:pt-12" : pad}>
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
      return wrap(<TimesBand rows={rows} />);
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
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-8 md:gap-y-14">
            {groups.map((g, i) => (
              <a key={i} href={visit} className="hv-card an-rv flex flex-col items-center text-center no-underline">
                <Photo src={g.photo} label={g.name ?? "group"} className="hv-arch h-[230px] w-full md:h-[420px]" />
                <h3 className="an-big m-0 mt-4 text-[24px] leading-tight md:mt-5 md:text-[32px]">{g.name}</h3>
                {g.text && <p className="mb-0 mt-1.5 max-w-[300px] text-sm leading-[1.6]" style={muted}>{g.text}</p>}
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
          <div className="mx-auto max-w-[920px] border-b" style={lineBorder}>
            {events.map((e, i) => (
              <a key={i} href={visit} className="an-rv grid grid-cols-[76px_1fr] items-center gap-5 border-t px-1 py-5 no-underline md:grid-cols-[120px_1fr_auto] md:gap-8 md:py-7" style={lineBorder}>
                <div className="text-center">
                  <div className="an-big text-[44px] leading-none md:text-[60px]" style={{ color: "var(--an-act)" }}>{e.day}</div>
                  <div className="mt-1 text-xs font-bold tracking-[.16em]" style={muted}>{e.month}</div>
                </div>
                <div>
                  <h3 className="an-big m-0 text-[24px] leading-tight md:text-[34px]">{e.name}</h3>
                  <div className="mt-1 text-sm" style={muted}>{[e.time, e.place].filter(Boolean).join(" · ")}</div>
                </div>
                <span className="col-span-2 flex min-h-11 items-center justify-center rounded-full border px-6 text-sm font-semibold md:col-span-1" style={lineBorder}>{text(c, "remindLabel", "Remind me")}</span>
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
        <div className="an-rv rounded-[24px] px-6 py-12 text-center md:rounded-[32px] md:px-16 md:py-20" style={{ background: "var(--an-act)", color: "var(--an-btnt)" }}>
          <h2 className="an-big m-0 text-[clamp(38px,6vw,72px)] leading-[1.04]">{text(c, "title", "Give cheerfully.")}</h2>
          <p className="mx-auto mb-0 mt-4 max-w-[520px] text-base leading-[1.65] opacity-90 md:text-lg">{text(c, "text")}</p>
          {cards.length > 0 && (
            <div className="mx-auto mt-9 grid max-w-[900px] gap-6 md:mt-12 md:grid-cols-3 md:gap-0">
              {cards.map((g, i) => (
                <div key={i} className={cn("px-4 md:px-8", i > 0 && "md:border-l")} style={{ borderColor: "rgba(255,255,255,.3)" }}>
                  <strong className="an-big block text-[26px] font-normal md:text-[32px]">{g.title}</strong>
                  <span className="mt-1 block text-sm opacity-85">{g.text}</span>
                </div>
              ))}
            </div>
          )}
          <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Give now" fallbackHref={href} className="mt-9 min-h-[56px] rounded-full px-8 text-base font-bold md:mt-12" filled={{ background: "var(--an-btnt)", color: "var(--an-act)" }} />
        </div>,
        "give",
      );
    }

    case "booking":
      return wrap(
        <div className="mx-auto max-w-[760px] text-center">
          <Rule className="mb-6" />
          <h2 className="an-big an-rv m-0 text-[clamp(36px,5.6vw,64px)] leading-[1.06]"><Italic title={text(c, "title", "How can we pray for you?")} /></h2>
          <p className="mx-auto mb-8 mt-4 max-w-[520px] text-base leading-[1.65] md:text-lg" style={muted}>{text(c, "intro")}</p>
          <div className="text-left">
            <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send request")} thanks={text(c, "thanks", "Thank you. We are praying for you.")} note={text(c, "note", "No account needed.")} />
          </div>
        </div>,
        "prayer",
      );

    case "reviews": {
      const stories = items<{ name?: string; text?: string; role?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Their stories")} />
          <div className="grid gap-4 md:grid-cols-3 md:gap-6">
            {stories.map((s, i) => (
              <figure key={i} className="an-rv m-0 flex flex-col items-center gap-4 rounded-[22px] border px-6 py-8 text-center md:px-8 md:py-10" style={cardStyle}>
                <span className="an-big text-[64px] leading-[.5]" style={{ color: "var(--an-act)" }} aria-hidden="true">“</span>
                <blockquote className="an-big m-0 text-[20px] leading-[1.45] md:text-[22px]">{s.text}</blockquote>
                <figcaption className="mt-auto flex flex-col items-center gap-2 pt-2 text-sm" style={muted}>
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
      return wrap(<Faq c={c} />);

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "visit");

    case "team": {
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Our leaders")} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-8">
            {people.map((p, i) => (
              <div key={i} className="hv-card an-rv flex flex-col items-center text-center">
                <Photo src={p.photo} label="leader" className="hv-arch h-[230px] w-full md:h-[400px]" />
                <strong className="an-big mt-4 text-[24px] font-normal md:text-[30px]">{p.name}</strong>
                <div className="text-sm" style={muted}>{p.role}</div>
              </div>
            ))}
          </div>
        </>,
        "leaders",
      );
    }

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null];
      return wrap(
        <>
          <Heading title={text(c, "title", "Life at church")} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
            {shown.map((p, i) => (
              <Photo key={i} src={p} label="church life" className={cn("hv-card an-rv h-[170px] rounded-[14px] md:h-[300px]", i % 2 === 1 && "md:mt-8")} />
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
          <div className="grid gap-4 md:grid-cols-3 md:gap-6">
            {steps.map((s, i) => (
              <div key={i} className="an-rv flex flex-col items-center gap-3 rounded-[22px] border p-7 text-center md:p-9" style={cardStyle}>
                <span className="an-big text-[48px] leading-none" style={{ color: "var(--an-act)" }}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="an-big m-0 text-[28px] leading-none">{s.title}</h3>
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
            <p className="m-0 text-center text-[15px]" style={muted}>Products will show here.</p>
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
      return wrap(<p className="an-rv an-big mx-auto m-0 max-w-[900px] text-center text-[28px] leading-[1.2] md:text-[clamp(28px,4vw,50px)]">{text(c, "text")}</p>);

    default:
      return null;
  }
}

/* --------------------------------- sections -------------------------------- */

/** The service times: a row of up to three, each split by a thin line. */
function TimesBand({ rows }: { rows: { label?: string; value?: string }[] }) {
  if (rows.length === 0) return null;
  return (
    <div className="mx-auto grid max-w-[1000px] gap-6 text-center md:grid-flow-col md:auto-cols-fr md:gap-0">
      {rows.map((r, i) => (
        <div key={i} className={cn("an-rv px-4 md:px-8", i > 0 && "md:border-l")} style={lineBorder}>
          <div className="text-xs font-bold tracking-[.18em]" style={{ color: "var(--an-act)" }}>{String(r.label ?? "").toUpperCase()}</div>
          <div className="an-big mt-1.5 text-[26px] leading-tight md:text-[32px]">{r.value}</div>
        </div>
      ))}
    </div>
  );
}

function Hero({ section, site, times }: { section: PublishedSection; site: PublishedSite; times: PublishedSection | null }) {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const rows = times ? items<{ label?: string; value?: string }>(times.content).slice(0, 3) : [];

  return (
    <section id="top">
      <div className="an-bleed mt-4 py-10 md:mt-6 md:py-16" style={{ background: "var(--an-card2)" }}>
        <div className="mx-auto grid max-w-[1232px] items-center gap-9 px-5 md:grid-cols-[6fr_5fr] md:gap-14 md:px-6">
          <div className="flex flex-col items-center gap-5 text-center md:items-start md:gap-6 md:text-left">
            {text(c, "eyebrow") && <span className="text-[13px] font-bold tracking-[.16em]" style={{ color: "var(--an-act)" }}>{text(c, "eyebrow").toUpperCase()}</span>}
            <h1 className="an-big m-0 text-[clamp(48px,8vw,104px)] leading-[1]">
              {text(c, "headlineStart", "A place to")} <em>{text(c, "headlineEnd", "belong.")}</em>
            </h1>
            <p className="m-0 max-w-[520px] text-base leading-[1.7] md:text-xl" style={muted}>{text(c, "intro")}</p>
            <div className="flex flex-wrap justify-center gap-2.5 md:justify-start">
              <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Plan your visit" fallbackHref={visit} className="min-h-[54px] rounded-full px-7 font-bold" filled={accentBg} />
              <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Watch a sermon" fallbackHref={pageHref(site, "messages", "#watch")} defaultLook="outline" arrow={false} className="min-h-[54px] rounded-full px-7 font-semibold" outline={{ borderColor: "var(--an-act)", color: "var(--an-act)" }} />
            </div>
          </div>
          <Photo src={c.photo} label="your church" className="hv-arch mx-auto h-[420px] w-full max-w-[420px] md:h-[640px] md:max-w-none" />
        </div>
        {rows.length > 0 && (
          <div className="mx-auto mt-10 max-w-[1232px] border-t px-5 pt-8 md:mt-14 md:px-6 md:pt-10" style={lineBorder}>
            <TimesBand rows={rows} />
          </div>
        )}
      </div>
    </section>
  );
}

/** "We are glad you are here": a centred welcome, the pastor in an arch, and three values. */
function Welcome({ c }: { c: Record<string, unknown> }) {
  const values = items<{ title?: string; text?: string }>(c);
  const name = text(c, "name");
  return (
    <div className="grid items-center gap-9 md:grid-cols-[4fr_6fr] md:gap-20">
      <Photo src={c.photo} label="your pastor" className="hv-arch an-rv mx-auto h-[400px] w-full max-w-[380px] md:h-[620px] md:max-w-none" />
      <div className="flex flex-col gap-5 text-center md:gap-6 md:text-left">
        <span className="text-[13px] font-bold tracking-[.18em]" style={{ color: "var(--an-act)" }}>{text(c, "eyebrow", "WELCOME")}</span>
        <h2 className="an-big m-0 text-[clamp(38px,5.8vw,68px)] leading-[1.04]"><Italic title={text(c, "title", "We are glad you are here.")} /></h2>
        <p className="m-0 text-base leading-[1.8] md:text-lg" style={muted}>{text(c, "text")}</p>
        {values.length > 0 && (
          <div className="grid grid-cols-3 border-y py-5" style={lineBorder}>
            {values.map((v, i) => (
              <div key={i} className={cn("px-2 md:px-5", i > 0 && "border-l")} style={lineBorder}>
                <strong className="an-big text-[22px] font-normal md:text-[28px]">{v.title}</strong>
                <div className="mt-1 text-[13px] leading-[1.5] md:text-sm" style={muted}>{v.text}</div>
              </div>
            ))}
          </div>
        )}
        {name && (
          <div className="flex flex-col items-center gap-0.5 md:items-start">
            <strong className="an-big text-[24px] font-normal">{name}</strong>
            <span className="text-sm" style={muted}>{text(c, "role")}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Faq({ c }: { c: Record<string, unknown> }) {
  const faqs = items<{ q?: string; a?: string }>(c);
  return (
    <div className="mx-auto max-w-[820px]">
      <Heading title={text(c, "title", "New here?")} />
      <div className="border-b" style={lineBorder}>
        {faqs.map((f, i) => (
          <details key={i} open={i === 0} className="border-t py-1" style={lineBorder}>
            <summary className="flex min-h-[68px] cursor-pointer items-center justify-between gap-4">
              <span className="an-big text-[22px] leading-tight md:text-[28px]">{f.q}</span>
              <span className="hv-plus flex size-9 flex-none items-center justify-center rounded-full text-[22px]" aria-hidden="true">+</span>
            </summary>
            <p className="m-0 max-w-[660px] pb-5 text-base leading-[1.7] md:text-[17px]" style={muted}>{f.a}</p>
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
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
      <div className="flex flex-col gap-5">
        <h2 className="an-big an-rv m-0 text-[clamp(40px,6vw,72px)] leading-[1.04]"><Italic title={text(c, "title", "Plan your visit.")} /></h2>
        <div className="border-t" style={lineBorder}>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3.5 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right font-semibold">{value}</strong>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="min-h-[54px] rounded-full px-7 font-bold" filled={accentBg} />}
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-[54px] items-center rounded-full border-[1.5px] px-7 font-semibold no-underline" style={lineBorder}>Message us</a>}
        </div>
        {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
      </div>
      <MapBox address={address} className="rounded-[20px]" height="clamp(260px, 40vw, 480px)" />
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
    <footer className="mt-[72px] border-t py-12 text-center md:mt-[120px] md:py-16" style={{ ...lineBorder, background: "var(--an-card2)", ...ft.style }}>
      <div className="an-wrap flex flex-col items-center gap-6">
        <Logo site={site} />
        {ft.tagline && <p className="m-0 max-w-[460px] text-[15px] leading-[1.7]" style={muted}>{ft.tagline}</p>}
        <Rule className="w-full max-w-[420px]" />
        {ft.showMenu && (
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
          {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
        </nav>
        )}
        {(ft.showContact || ft.showSocial) && (
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]" style={muted}>
          {ft.showContact && phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {ft.showContact && email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
          {ft.showSocial && site.social.map((s) => (
            <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>
          ))}
        </div>
        )}
        {ft.links.length > 0 && <FooterLinks links={ft.links} wrap={false} />}
        <div className="flex w-full flex-wrap justify-between gap-2 border-t pt-6 text-[13px]" style={{ ...lineBorder, ...muted }}>
          <span>{ft.copyright}</span>
          {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
        </div>
      </div>
    </footer>
  );
}
