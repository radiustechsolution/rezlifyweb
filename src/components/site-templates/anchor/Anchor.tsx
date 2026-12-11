import { MapBox } from "../shared/MapBox";
import { ProductGrid } from "../shared/ProductGrid";
import { productsFor, headerContent } from "../anchor/helpers";
import { footerOf, FooterLinks } from "../shared/footer";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { ContactBand, SectionBand } from "../shared/band";
import { SiteMark } from "../shared/SiteMark";
import { InlineVideo } from "../shared/PlayVideo";
import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "./anchor.css";
import { BasketButton, BasketProvider } from "./Basket";
import { Groups } from "./Groups";
import { OrderLookup } from "./OrderLookup";
import { ProductPage } from "./Product";
import { isOn, items, pageHref, slugHref, safeUrl, text, themeVars, youtubeId } from "./helpers";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";

// Archivo with a width axis, so headlines can be tall and narrow. Kept in the project (no Google Fonts at build).
// Licence: SIL Open Font License (src/app/fonts/Archivo-OFL.txt).
const archivo = localFont({
  src: "../../../app/fonts/Archivo-latin-wdth-variable.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

/** Anchor: a bold, modern church website. Draws one page of a published site. */
export function Anchor({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  // Moving parts are switched off for the whole page if the owner turned them off on any section that has them.
  const hero = page.sections.find((s) => s.type === "hero");
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const noMarquee = page.sections.some((s) => !isOn(s, "marquee"));

  return (
    <div className={cn("an-root", archivo.variable, still && "an-still", noMarquee && "an-nomarquee")} style={themeVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
      <div className="an-wrap">
        <Header site={site} page={page} />
        {lookup ? (
          <OrderLookup site={site.name} enabled={!site.basePath} />
        ) : product ? (
          <ProductPage site={site} product={product} />
        ) : (
          page.sections.map((section) => <Section key={section.id} section={section} site={site} first={section === page.sections[0] && !hero} />)
        )}
      </div>
      <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- pieces --------------------------------- */

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

function Logo({ site, size = 20 }: { site: PublishedSite; size?: number }) {
  return (
    <span className="an-big flex items-center gap-2 leading-none" style={{ fontSize: size * 1.25 }}>
      <SiteMark site={site}>
        <span className="block rotate-45 rounded-[4px]" style={{ width: size * 0.7, height: size * 0.7, background: "var(--an-act)" }} />
      </SiteMark>
    </span>
  );
}

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  const visit = pageHref(site, "visit", "#visit");
  return (
    <header className="flex items-center justify-between gap-3 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:py-5">
      <Link href={slugHref(site, "")} className="no-underline"><Logo site={site} size={16} /></Link>
      <nav aria-label="Pages" className="hidden gap-0.5 text-[15px] font-medium md:flex">
        {menu.map((p) => (
          <a key={p.key} href={slugHref(site, p.slug)} className="flex min-h-11 items-center px-4 no-underline" style={p.key === page.key ? undefined : muted} aria-current={p.key === page.key ? "page" : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-2">
        <BasketButton />
        <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Visit" fallbackHref={visit} className="min-h-[42px] whitespace-nowrap rounded-full px-4 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />
      </div>
    </header>
  );
}

/** A photo from the owner, or a placeholder where theirs will go. */
function Photo({ src, label, className, style }: { src?: unknown; label: string; className?: string; style?: React.CSSProperties }) {
  const url = safeUrl(src);
  return (
    <div className={cn("an-ph", className)} style={style} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" /> : <span>Photo</span>}
    </div>
  );
}

/** A heading with its last word in the accent colour; the owner's own words, just styled. */
function Heading({ title, intro, plain }: { title: string; intro?: string; plain?: boolean }) {
  const words = title.trim().split(" ");
  const last = words.length > 1 && !plain ? words.pop() : null;
  return (
    <div className="an-rv mb-[22px] flex flex-col gap-2.5 md:mb-10 md:flex-row md:items-end md:justify-between md:gap-8">
      <h2 className="an-big m-0 text-[clamp(48px,9.4vw,120px)] leading-[.92]">
        {last ? <>{words.join(" ")} <span style={{ color: "var(--an-act)" }}>{last}</span></> : title}
      </h2>
      {intro && <p className="m-0 max-w-[360px] text-[15px] leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
    </div>
  );
}

const pad = "pt-[68px] md:pt-[130px]";

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  switch (section.type) {
    case "hero":
      return section.variant === "photo-overlay" ? <HeroOverlay section={section} site={site} /> : <HeroPill section={section} site={site} />;

    case "about":
      return section.variant === "quote" ? wrap(<Quote c={c} />) : wrap(<Statement c={c} />);

    case "services": {
      const rows = items<{ label?: string; value?: string }>(c);
      return wrap(
        <div className="grid gap-0 md:grid-cols-4 md:gap-6">
          {rows.map((r, i) => (
            <div key={i} className="an-rv flex items-baseline justify-between border-t py-3.5 md:flex-col md:items-stretch md:gap-1.5 md:border-l-2 md:border-t-0 md:py-0 md:pl-5" style={{ borderColor: "var(--an-line)" }}>
              <span className="text-[13px] font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{String(r.label ?? "").toUpperCase()}</span>
              <span className="an-big text-[28px] leading-none md:text-[54px]">{r.value}</span>
            </div>
          ))}
        </div>,
      );
    }

    case "ministries": {
      const groups = items<{ name?: string; text?: string; photo?: string }>(c).map((g) => ({
        name: String(g.name ?? ""),
        text: String(g.text ?? ""),
        photo: <Photo src={g.photo || c.photo} label={String(g.name ?? "") || "this group"} className="h-full w-full" />,
      }));
      return wrap(
        <>
          <Heading title={text(c, "title", "Find your people")} intro={text(c, "intro")} />
          <Groups groups={groups} joinLabel={text(c, "joinLabel", "Join this group")} joinHref={pageHref(site, "visit", "#visit")} />
        </>,
        "groups",
      );
    }

    case "sermons":
      return wrap(<Messages c={c} />, "message");

    case "events": {
      const events = items<{ day?: string; month?: string; name?: string; time?: string; place?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "What’s on")} intro={text(c, "intro")} />
          <div className={cn("an-rail md:grid-cols-3", isOn(section, "rail") && "an-rail-on")}>
            {events.map((e, i) => (
              <div key={i} className="an-rv an-lift block overflow-hidden rounded-[20px] border md:rounded-[28px]" style={{ background: "var(--an-card)", ...lineBorder }}>
                <div className="relative">
                  <Photo src={e.photo} label="event" className="h-[170px] md:h-[260px]" />
                  <div className="absolute left-3.5 top-3.5 rounded-[14px] px-3.5 py-2 text-center" style={accentBg}>
                    <div className="an-big text-[28px] leading-none">{e.day}</div>
                    <div className="text-[11px] font-extrabold tracking-[.1em]">{e.month}</div>
                  </div>
                </div>
                <div className="p-4 md:p-[22px]">
                  <h3 className="an-big m-0 text-[28px] leading-none md:text-[40px]">{e.name}</h3>
                  <div className="mt-1.5 text-sm" style={muted}>{[e.time, e.place].filter(Boolean).join(" · ")}</div>
                </div>
              </div>
            ))}
          </div>
        </>,
        "events",
      );
    }

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Your next step")} />
          <div className="grid gap-2.5 md:grid-cols-3 md:gap-[18px]">
            {steps.map((s, i) => (
              <div key={i} className="an-rv flex flex-col gap-3.5 rounded-[20px] border p-5 md:min-h-[300px] md:rounded-[28px] md:p-8" style={{ background: "var(--an-card)", ...lineBorder }}>
                <span className="an-big text-[56px] leading-[.9] md:text-[90px]" style={{ color: "var(--an-act)" }}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="an-big m-0 text-[34px] leading-none md:text-[48px]">{s.title}</h3>
                <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{s.text}</p>
                <a href={pageHref(site, "visit", "#visit")} className="mt-auto text-sm font-bold no-underline">Take this step ↗</a>
              </div>
            ))}
          </div>
        </>,
      );
    }

    case "give":
      return wrap(
        <div className="an-rv flex flex-col gap-5 rounded-[24px] p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:rounded-[40px] md:p-14" style={accentBg}>
          <div className="flex flex-col gap-3">
            <h2 className="an-big m-0 text-[clamp(52px,9.4vw,120px)] leading-[.9]">{text(c, "title", "Give.")}</h2>
            <p className="m-0 max-w-[420px] text-[15px] leading-[1.55] opacity-85 md:text-lg">{text(c, "text")}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Give once" fallbackHref={pageHref(site, "visit", "#visit")} className="min-h-[54px] rounded-full px-8 text-[17px] font-extrabold md:min-h-[62px]" filled={{ background: "var(--an-btnt)", color: "var(--an-btn)" }} />
            <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Give monthly" fallbackHref={pageHref(site, "visit", "#visit")} defaultLook="outline" arrow={false} className="min-h-[54px] rounded-full px-[30px] text-[17px] font-extrabold md:min-h-[62px]" outline={{ borderColor: "var(--an-btnt)" }} />
          </div>
        </div>,
        "give",
      );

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

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null];
      return wrap(
        <>
          <Heading title={text(c, "title", "Follow along")} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3.5">
            {shown.map((p, i) => (
              <Photo key={i} src={p} label="church life" className="an-rv an-lift h-[150px] rounded-[14px] md:h-[300px] md:rounded-3xl" />
            ))}
          </div>
        </>,
      );
    }

    case "faq": {
      const faqs = items<{ q?: string; a?: string }>(c);
      return wrap(
        <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-14">
          <Heading title={text(c, "title", "First time?")} />
          <div className="flex flex-col gap-3">
            {faqs.map((f, i) => (
              <details key={i} className="an-faq rounded-[18px] border px-5" style={{ background: "var(--an-card)", ...lineBorder }}>
                <summary className="flex min-h-[66px] items-center justify-between gap-4 text-base font-bold md:min-h-[76px] md:text-[19px]">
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
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "visit");

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* --------------------------------- heroes --------------------------------- */

function HeroPill({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  // Twelve cards, sliding; the list is repeated so the loop has no gap.
  const sizes = [[300, 400], [360, 320], [280, 440], [340, 360], [300, 420], [360, 340]];
  const cards = Array.from({ length: 12 }, (_, i) => ({ i, photo: photos[i % Math.max(photos.length, 1)], size: sizes[i % 6] }));

  return (
    <section className="pt-4 md:pt-10">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-4 md:mb-3.5">
        <span className="text-[13px] font-semibold md:text-[15px]" style={muted}>{text(c, "eyebrow")}</span>
        {text(c, "badge") && (
          <span className="flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold" style={lineBorder}>
            <span className="size-2 rounded-full" style={{ background: "#3DDC84" }} />
            {text(c, "badge")}
          </span>
        )}
      </div>

      <h1 className="an-big m-0 text-[clamp(70px,19.5vw,250px)] leading-[.86]">
        {text(c, "headlineStart", "Welcome")}
        <br />
        <Photo src={c.photo} label="your church" className="relative -top-1 mx-1.5 inline-flex h-[60px] w-[120px] rounded-full align-middle md:-top-2.5 md:mx-3.5 md:h-40 md:w-[300px]" />
        <span style={{ color: "var(--an-act)" }}>{text(c, "headlineEnd", "home.")}</span>
      </h1>

      <div className="mt-5 flex flex-col gap-4 md:mt-9 md:flex-row md:items-center md:justify-between md:gap-8">
        <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
        <div className="flex flex-wrap gap-2.5">
          <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Plan your visit" fallbackHref={visit} className="min-h-[52px] rounded-full px-7 text-base font-bold md:min-h-[58px]" filled={accentBg} />
          <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Watch online" fallbackHref={pageHref(site, "messages", "#message")} defaultLook="outline" arrow={false} className="min-h-[52px] rounded-full px-[26px] font-semibold md:min-h-[58px]" outline={lineBorder} />
        </div>
      </div>

      <div className="an-mq-clip an-bleed mt-6 h-[290px] overflow-hidden md:mt-11 md:h-[470px]" aria-hidden="true">
        <div className="an-mq flex h-full w-max gap-2.5 md:gap-4">
          {cards.map(({ i, photo, size }) => (
            <Photo
              key={i}
              src={photo}
              label="church life"
              className={cn("flex-none rounded-[18px] md:rounded-[28px]", i % 2 === 0 ? "self-start" : "self-end")}
              style={{ width: `clamp(${Math.round(size[0] * 0.63)}px, ${(size[0] / 1280) * 100}vw, ${size[0]}px)`, height: `clamp(${Math.round(size[1] * 0.63)}px, ${(size[1] / 1280) * 100}vw, ${size[1]}px)` }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** The same welcome as words on a full photo, for owners who prefer a calmer start. */
function HeroOverlay({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  return (
    <section className="pt-4 md:pt-10">
      <div className="an-bleed relative flex min-h-[520px] items-end overflow-hidden rounded-[24px] md:min-h-[640px] md:rounded-[40px]">
        <Photo src={c.photo} label="your church" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.15) 0%, rgba(0,0,0,.72) 100%)" }} />
        <div className="relative mx-auto flex w-full max-w-[1232px] flex-col gap-4 p-6 text-white md:gap-6 md:p-14">
          {text(c, "eyebrow") && <span className="text-[13px] font-semibold opacity-85 md:text-[15px]">{text(c, "eyebrow")}</span>}
          <h1 className="an-big m-0 text-[clamp(64px,15vw,200px)] leading-[.88]">
            {text(c, "headlineStart", "Welcome")} <span style={{ color: "var(--an-act)" }}>{text(c, "headlineEnd", "home.")}</span>
          </h1>
          <p className="m-0 max-w-[520px] text-base leading-[1.6] opacity-90 md:text-xl">{text(c, "intro")}</p>
          <div className="flex flex-wrap gap-2.5">
            <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Plan your visit" fallbackHref={pageHref(site, "visit", "#visit")} className="min-h-[52px] rounded-full px-7 font-bold" filled={accentBg} />
            <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Watch online" fallbackHref={pageHref(site, "messages", "#message")} defaultLook="outline" arrow={false} className="min-h-[52px] rounded-full px-[26px] font-semibold" outline={{ borderColor: "rgba(255,255,255,.6)" }} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- sections -------------------------------- */

function Statement({ c }: { c: Record<string, unknown> }) {
  return (
    <p className="an-rv an-head m-0 max-w-[1100px] text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] md:text-[clamp(28px,5vw,64px)]">
      {text(c, "before")}
      {text(c, "highlight") && <span style={{ color: "var(--an-act)" }}>{text(c, "highlight")}</span>}
      {text(c, "after")}
    </p>
  );
}

function Quote({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv grid items-center gap-5 md:grid-cols-[4fr_8fr] md:gap-12">
      <Photo src={c.photo} label="your pastor" className="h-80 rounded-[20px] md:h-[520px] md:rounded-[32px]" />
      <figure className="m-0 flex flex-col gap-4 md:gap-6">
        <blockquote className="an-head m-0 text-[22px] font-semibold leading-[1.2] tracking-[-0.025em] md:text-[clamp(22px,3.4vw,44px)]">“{text(c, "quote")}”</blockquote>
        <figcaption className="flex items-center gap-3 text-[15px]">
          <span className="h-0.5 w-11" style={{ background: "var(--an-act)" }} />
          <strong>{text(c, "name")}</strong>
          <span style={muted}>{text(c, "role")}</span>
        </figcaption>
      </figure>
    </div>
  );
}

const BARS = [14, 26, 38, 22, 44, 30, 18, 40, 28, 12, 34, 46, 24, 16, 36, 28, 42, 20, 32, 14, 26, 38, 22, 44, 30, 18, 40, 28, 12, 34];

function Messages({ c }: { c: Record<string, unknown> }) {
  const list = items<{ title?: string; speaker?: string; length?: string; date?: string; videoUrl?: string; audioUrl?: string }>(c);
  const latest = list[0];
  const video = safeUrl(latest?.videoUrl);
  const audio = safeUrl(latest?.audioUrl);
  const pill = "flex min-h-[46px] items-center rounded-full border-[1.5px] px-5 text-sm font-semibold no-underline";

  return (
    <>
      <Heading title={text(c, "title", "Latest message")} intro={text(c, "intro")} />
      <div className="grid items-stretch gap-3.5 md:grid-cols-[5fr_6fr] md:gap-6">
        <div className="flex flex-col justify-between gap-3.5 rounded-[20px] p-5 md:gap-5 md:rounded-[32px] md:p-9" style={{ background: "var(--an-card2)" }}>
          <div>
            <div className="text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>THIS SUNDAY</div>
            <h3 className="an-big mb-0 mt-2 text-[38px] leading-[.95] md:text-[64px]">{latest?.title}</h3>
            <div className="mt-2 text-[15px]" style={muted}>{[latest?.speaker, latest?.date].filter(Boolean).join(" · ")}</div>
          </div>
          <InlineVideo url={latest?.videoUrl} title={`Play ${latest?.title ?? "message"}`}>
            <span className="flex size-[52px] flex-none items-center justify-center rounded-full text-xl md:size-16" style={accentBg} aria-hidden="true">▶</span>
            <span className="flex h-[50px] items-center gap-[3px] overflow-hidden" aria-hidden="true">
              {BARS.map((h, i) => <span key={i} className="an-bar" style={{ height: h }} />)}
            </span>
          </InlineVideo>
          {(video || audio) && (
            <div className="flex flex-wrap gap-2.5">
              {video && !youtubeId(video) && <a href={video} className={pill} style={lineBorder}>Watch video</a>}
              {audio && <a href={audio} className={pill} style={lineBorder} download>Download</a>}
            </div>
          )}
        </div>

        <div className="border-b" style={lineBorder}>
          {list.slice(0, 6).map((m, i) => (
            <div key={i} className="an-row an-rv grid grid-cols-[1fr_40px] items-center gap-3 rounded-xl border-t px-0 py-3.5 md:grid-cols-[60px_1fr_140px_90px_48px] md:gap-5 md:px-2 md:py-5" style={lineBorder}>
              <span className="an-big hidden text-[22px] md:block" style={{ color: "var(--an-act)" }}>{String(i + 1).padStart(2, "0")}</span>
              <div>
                <strong className="text-base md:text-xl">{m.title}</strong>
                <div className="text-[13px] md:hidden" style={muted}>{m.speaker}</div>
              </div>
              <span className="hidden text-sm md:block" style={muted}>{m.speaker}</span>
              <span className="hidden text-sm md:block" style={muted}>{m.length}</span>
              <span className="flex size-10 items-center justify-center rounded-full" style={accentBg} aria-hidden="true">▶</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Visit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Opening times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  const reach = wa ?? (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : email ? `mailto:${email}` : null);
  const title = text(c, "title", "Come visit.");
  const words = title.split(" ");
  const last = words.length > 1 ? words.pop() : null;

  return (
    <div className="grid items-center gap-[22px] md:grid-cols-2 md:gap-12">
      <div className="flex flex-col gap-[18px]">
        <h2 className="an-big an-rv m-0 text-[clamp(48px,9.4vw,120px)] leading-[.92]">
          {last ? <>{words.join(" ")} <span style={{ color: "var(--an-act)" }}>{last}</span></> : title}
        </h2>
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
            <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Tell us you are coming" fallbackHref={reach} className="min-h-14 justify-center rounded-[14px] text-base font-bold" filled={accentBg} />
            {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
          </div>
        )}
      </div>
      <MapBox address={address} className="rounded-3xl md:rounded-[36px]" height="clamp(260px, 48vw, 620px)" />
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
    <footer className="mt-[68px] overflow-hidden border-t pt-8 md:mt-[130px] md:pt-14" style={{ ...lineBorder, background: "var(--an-card)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-[26px] md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3.5 md:col-span-1">
          <Logo site={site} />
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
      <div className="an-wrap mt-[30px] flex justify-between text-[13px] md:mt-11" style={muted}>
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
      <div aria-hidden="true" className="an-big mt-4 -mb-1.5 select-none whitespace-nowrap text-center text-[clamp(70px,34vw,440px)] leading-[.8] md:mb-[-18px] md:mt-6" style={{ color: "var(--an-card2)" }}>
        {site.title.split(" ")[0].toLowerCase()}
      </div>
    </footer>
  );
}
