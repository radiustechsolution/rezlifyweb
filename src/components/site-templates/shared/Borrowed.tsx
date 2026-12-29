import type { ReactNode } from "react";
import { borrows } from "@/lib/borrowed-looks";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { isOn, items, pageHref, productsFor, safeUrl, shopLink, text } from "../anchor/helpers";
import { Albums } from "../hearth/Albums";
import { Books, type Book } from "../hearth/Books";
import { CtaBanner, SocialLinks } from "../hearth/ClosingLayouts";
import { BeliefsCarousel } from "../hearth/CornerstoneLayouts";
import { EventsLayout, type EventRow } from "../hearth/EventsLayouts";
import { InvolvedLayout } from "../hearth/InvolvedLayouts";
import { Messages, type Message } from "../hearth/Messages";
import { MissionLayout } from "../hearth/MissionLayouts";
import { PrayerForm } from "../hearth/PrayerForm";
import { LensCalendar } from "../lens/LensCalendar";
import { LensHero } from "../lens/LensHero";
import { LensYou } from "../lens/LensYou";
import { ShelfBand } from "../hearth/ShelfBlocks";
import { ShelfGrid } from "../hearth/ShelfBooks";
import { TrustStrip } from "../hearth/ShelfParts";
import { SignupForm } from "../hearth/SignupForm";
import { StartLayout } from "../hearth/StartLayouts";
import { Words } from "../hearth/Words";
import { BeliefsLayout, StoriesLayout } from "../hearth/WordsLayouts";
import { Fill } from "../orbit/motion";
import { SwiftMenu } from "../swift/SwiftBits";
import { Cta, Faq, Gallery, Heading, Menu, Photo, Pricing, Reviews, Stats, Steps, Team } from "./blocks";
import { SeeAll, SiteButton, hasSeeAll } from "./btn";
import { HeroSlides } from "./HeroSlides";
import { heroEdge } from "./hero-width";
import { ShopGrid } from "./shop";
import { Categories } from "./store-blocks";
import "../hearth/hearth.css";
import "../hearth/cornerstone.css";
import "./any.css";
import "./openings.css";

/**
 * Looks that one design made first, drawn for the others. The church designs' layouts are used as they are: the
 * .anx-hr wrapper gives them the colours they ask for from the design they are on. Returns undefined when this is
 * not a borrowed look, or there is nothing in the section yet, so the usual drawing (and its hint) takes over.
 */

type Content = Record<string, unknown>;
type Wrap = (children: ReactNode, id?: string) => ReactNode;

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const SHOPS = ["home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow"];

const contactHref = (site: PublishedSite) => pageHref(site, "contact", "#contact");
const bookHref = (site: PublishedSite, service?: string) => {
  const base = pageHref(site, "book", contactHref(site));
  if (!service) return base;
  const [path, hash] = base.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}service=${encodeURIComponent(service)}${hash ? `#${hash}` : ""}`;
};
const usualHref = (site: PublishedSite) => (SHOPS.includes(site.templateKey) ? shopLink(site) : contactHref(site));

/** The section's words with our own filled in where the owner left one empty, so a church's words never show elsewhere. */
const filled = (c: Content, more: Record<string, string>): Content => ({ ...c, ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, text(c, k).trim() || v])) });

type Row = { name?: string; title?: string; label?: string; text?: string; value?: string; price?: string; photo?: string; link?: string };

export function borrowedLook(section: PublishedSection, site: PublishedSite, wrap: Wrap): ReactNode | undefined {
  const { type, variant: v, content: c } = section;
  if (!borrows(site.templateKey, type, v)) return undefined;

  const box: Wrap = (children, id) => wrap(<div className="anx">{children}</div>, id);
  const church: Wrap = (children, id) => wrap(<div className="anx anx-hr">{children}</div>, id);
  const list = items(c);
  const still = !isOn(section, "animations");
  const rail = isOn(section, "rail");
  const head = (fallback: string) => <Heading title={text(c, "title", fallback)} intro={text(c, "intro")} />;

  switch (type) {
    case "hero":
      if (v === "camera" || v === "justme" || v === "onephoto") return wrap(<div className={cn("anx", still && "ln-still")}><Opening section={section} site={site} /></div>);
      return wrap(<div className="anx anx-hr anx-welcome"><Welcome section={section} site={site} /></div>);

    case "about": {
      // Each design words this section its own way: a title, a heading, or one line with a highlighted middle.
      const line = [text(c, "before"), text(c, "highlight"), text(c, "after")].join(" ").replace(/\s+/g, " ").trim();
      const row = items<Row>(c)[0];
      const title = text(c, "title").trim() || text(c, "heading").trim() || line || row?.title || "";
      const body = text(c, "text") || row?.text || "";
      if (!title && !body.trim()) return undefined;
      const words = filled({ ...c, title, text: body, photo: c.photo || row?.photo }, { eyebrow: "About us", buttonLink: pageHref(site, "about", contactHref(site)) });
      if (v === "photoquote") return church(<MissionLayout c={words} site={site} layout="photoquote" />, "about");
      return church(
        <div className="hr-card an-rv px-6 py-12 text-center md:px-10 md:py-14">
          <div className="text-sm font-extrabold uppercase tracking-[.08em]" style={act}><Words c={words} k="eyebrow" /></div>
          <div className="hr-h mx-auto mb-6 mt-3.5 max-w-[760px] text-[clamp(24px,3.4vw,32px)] !leading-[1.3]">{title || body}</div>
          {body && title && <p className="mx-auto mb-6 mt-0 max-w-[620px] text-base leading-[1.65]" style={muted}><Words c={words} k="text" /></p>}
          {text(c, "buttonLabel") && <SiteButton site={site} c={words} labelKey="buttonLabel" fallbackLabel="Learn more" fallbackHref={contactHref(site)} className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />}
        </div>,
        "about",
      );
    }

    case "services": {
      if (v === "offer" || list.length === 0) return undefined;
      const rows = items<Row>(c);
      if (v === "trust") {
        return church(
          <>
            {(text(c, "title") || text(c, "intro")) && head("Why choose us")}
            <TrustStrip rows={rows.map((r) => ({ label: r.name || r.title || r.label, value: r.text || r.value }))} look="cards" />
          </>,
          "services",
        );
      }
      return box(
        <>
          {head("What we do")}
          <div className={v === "showcase" ? "anx-pair" : "anx-titled"}>
            {rows.map((r, i) => {
              const big = r.title || r.name || r.label || "";
              const small = r.title ? r.name || r.label || "" : "";
              const words = r.text || r.value || "";
              const href = r.link?.trim() ? r.link.trim() : bookHref(site, r.name || r.title || r.label);
              return (
                <a key={i} href={href} className={cn("an-rv block text-inherit no-underline", v === "titled" && "anx-poster anx-round", v === "titled" && !safeUrl(r.photo) && "anx-bare")}>
                  {v === "titled" ? (
                    <>
                      {safeUrl(r.photo) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={safeUrl(r.photo) ?? ""} alt="" loading="lazy" />
                      )}
                      <span className="anx-over">
                        {small && <span className="block text-[13px] font-semibold opacity-85">{small}</span>}
                        <span className="an-big block whitespace-pre-line text-[26px] leading-[1.1]">{big}</span>
                        {words && <span className="mt-2 block text-[14px] leading-[1.5] opacity-90">{words}</span>}
                        {r.price && <strong className="mt-2 block text-[15px]">{r.price}</strong>}
                      </span>
                    </>
                  ) : (
                    <>
                      <Photo src={r.photo} label={big || "your work"} className="anx-round aspect-[4/3] w-full" />
                      <span className="mt-4 flex items-baseline justify-between gap-4">
                        <span className="an-big text-[22px] leading-tight md:text-[28px]">{r.name || big}</span>
                        {r.price && <strong className="shrink-0 text-[16px]" style={act}>{r.price}</strong>}
                      </span>
                      {words && <span className="mt-1.5 block max-w-[460px] text-[15px] leading-[1.6]" style={muted}>{words}</span>}
                    </>
                  )}
                </a>
              );
            })}
          </div>
        </>,
        "services",
      );
    }

    case "products": {
      if (v === "grid") return undefined;
      const { list: all, all: isAll } = productsFor(site, c, section.id);
      if (all.length === 0) return undefined;
      const limit = Math.max(1, Math.min(Number(c.count) || 24, 60));
      return box(
        <>
          {head("Shop")}
          {v === "rows" ? (
            <SwiftMenu urlFilters={isAll} site={site} products={all} limit={limit} find="Search products" />
          ) : (
            <ShopGrid total={isAll && !hasSeeAll(c) ? site.productTotal : undefined} urlFilters={isAll} site={site} products={all} limit={limit} filters tabs prices cols="md:grid-cols-4" />
          )}
          <SeeAll site={site} c={c} />
        </>,
        "shop",
      );
    }

    case "gallery": {
      // Some designs keep their photos one by one with a name under each. Those come along too.
      const given = Array.isArray(c.photos) ? (c.photos as unknown[]).filter(Boolean) : [];
      const photos = given.length ? given : items<{ photo?: unknown }>(c).map((r) => r.photo).filter(Boolean);
      if (v !== "cluster") return box(<Gallery c={{ ...c, photos }} variant={v} card="anx-card" label="photo" fallback="Photos" />, "photos");
      const shown = photos.length ? photos.slice(0, 5) : [null, null, null, null, null];
      return box(
        <>
          {head("Photos")}
          <div className="anx-cluster">
            {shown.map((p, i) => <Photo key={i} src={p} label="photo" className="anx-round an-rv" />)}
          </div>
        </>,
        "photos",
      );
    }

    case "reviews": {
      if (list.length === 0) return undefined;
      if (v === "quote" || v === "wall") return church(<>{head("What people say")}<StoriesLayout stories={items(c)} layout={v} /></>, "reviews");
      return box(<Reviews c={c} variant={v} fallback="What people say" />, "reviews");
    }

    case "team": {
      if (list.length === 0) return undefined;
      if (v === "list" || v === "grid") return box(<Team c={c} variant={v === "grid" ? "default" : "list"} card="anx-card" />, "team");
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return box(
        <>
          {head("Meet the team")}
          <div className="grid gap-5 md:gap-8">
            {people.map((p, i) => (
              <div key={i} className={cn("an-rv grid overflow-hidden", v === "split" ? "items-stretch gap-5 md:grid-cols-[1fr_1.15fr] md:gap-8" : "anx-card md:grid-cols-[2fr_3fr]")}>
                <Photo src={p.photo} label={p.name ?? "team member"} className={cn("anx-fill", v === "split" ? "anx-round min-h-[300px] md:min-h-[440px]" : "min-h-[260px]")} />
                <div className={cn("flex flex-col justify-center p-6 md:p-10", v === "split" && "anx-card")}>
                  <h3 className="an-big m-0 text-[clamp(24px,3vw,32px)] leading-[1.15]">{p.name}</h3>
                  {p.role && <span className="mt-1.5 block text-[14px] font-bold" style={act}>{p.role}</span>}
                  {p.text && <p className="mb-0 mt-4 whitespace-pre-line text-[16px] leading-[1.7]" style={muted}>{p.text}</p>}
                </div>
              </div>
            ))}
          </div>
        </>,
        "team",
      );
    }

    case "pricing":
      if (list.length === 0) return undefined;
      return box(<Pricing c={c} variant="cards" bookHref={(service) => bookHref(site, service)} card="anx-card" />, "prices");

    case "stats":
      if (list.length === 0) return undefined;
      return box(<>{text(c, "title") && head("")}<Stats c={c} variant={v} /></>);

    case "steps": {
      if (list.length === 0) return undefined;
      if (v === "compact" || v === "row") return church(<>{head("How it works")}<StartLayout steps={items(c)} layout={v} rail={rail} /></>, "how");
      return box(<Steps c={c} variant={v} badge="rounded-[12px]" fallback="How it works" />, "how");
    }

    case "faq": {
      if (list.length === 0) return undefined;
      if (v === "stacked") return box(<Faq c={c} variant="stacked" fallback="Good to know" />, "faq");
      if (v === "beliefs") return church(<BeliefsLayout title={text(c, "title", "Good to know")} beliefs={items(c)} />, "faq");
      return church(<>{head("Good to know")}<BeliefsCarousel beliefs={items(c)} /></>, "faq");
    }

    case "menu":
      if (list.length === 0) return undefined;
      return box(<Menu c={c} variant="cards" card="anx-card" orderHref={(dish) => bookHref(site, dish)} />, "menu");

    case "events": {
      if (list.length === 0) return undefined;
      const events = items<EventRow>(c);
      return church(
        <>
          {head("Upcoming events")}
          {v === "list" ? (
            <div className="grid gap-5">
              {events.map((e, i) => (
                <div key={i} className="hr-card an-rv flex flex-wrap overflow-hidden">
                  <div className="flex-[1_1_380px] p-7 md:p-9">
                    <div className="hr-h text-2xl"><Words c={e} k="name" /></div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {e.place && <span className="hr-chip"><Words c={e} k="place" /></span>}
                      {(e.day || e.month) && <span className="hr-chip">{[e.day, e.month].filter(Boolean).join(" ")}</span>}
                      {e.time && <span className="hr-chip"><Words c={e} k="time" /></span>}
                    </div>
                    {e.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={muted}><Words c={e} k="text" /></p>}
                    {safeUrl(e.photosUrl) && <a href={safeUrl(e.photosUrl) ?? undefined} className="hr-btn mt-5">See photos</a>}
                  </div>
                  <Photo src={e.photo} label={e.name ?? "event"} className="anx-fill min-h-[220px] flex-[1_1_380px]" />
                </div>
              ))}
            </div>
          ) : (
            <EventsLayout events={events} layout={v} visit={contactHref(site)} rail={rail} />
          )}
        </>,
        "events",
      );
    }

    case "cta": {
      const words = filled(c, { title: "Ready when you are", buttonLink: usualHref(site) });
      if (!text(c, "title").trim() && !text(c, "text").trim()) return wrap(<div className="anx"><Cta site={site} c={words} variant="centered" href={usualHref(site)} fallbackTitle="Ready when you are" fallbackLabel="Get in touch" /></div>);
      return church(<CtaBanner c={words} site={site} variant={v} />, "join");
    }

    case "text": {
      const body = text(c, "text").trim();
      if (!body) return undefined;
      if (v === "statement") return box(<Fill text={body} still={still} />);
      if (v === "lead") return box(<div className="anx-lead an-rv">{body.split(/\n\s*\n/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}</div>);
      return box(<p className="an-rv m-0 max-w-[760px] whitespace-pre-line text-[16px] leading-[1.75] md:text-[18px]"><Words c={c} k="text" /></p>);
    }

    case "categories":
      if (!items<{ name?: string }>(c).some((t) => t.name)) return undefined;
      return box(<Categories c={c} site={site} variant={v} />);

    case "books": {
      if (list.length === 0) return undefined;
      const books = items<Book>(c);
      return church(
        <>
          {head("Books")}
          {v === "grid" ? <ShelfGrid list={books} look={isOn(section, "lookinside")} basePath={site.basePath ?? ""} /> : <Books list={books} layout={v} />}
        </>,
        "books",
      );
    }

    case "sermons":
      if (list.length === 0) return undefined;
      return church(<>{head("Messages")}<Messages list={items<Message>(c)} layout={v} allHref={pageHref(site, "messages", "#watch")} /></>, "watch");

    case "ministries":
      if (list.length === 0) return undefined;
      return church(<>{head("Get involved")}<InvolvedLayout teams={items(c)} layout={v} visit={contactHref(site)} /></>, "groups");

    case "albums":
      return (
        <Albums
          site={site}
          layout={v}
          render={(body) => church(<>{head("Photos")}{body}</>, "photos")}
        />
      );

    case "social":
      if (site.social.length === 0) return undefined;
      return church(<SocialLinks c={filled(c, { title: "Follow us" })} site={site} layout={v} />, "follow");

    case "booking": {
      if (v === "calendar") {
        // A row is a taken day unless it says it is open.
        const taken = items<Row>(c).filter((r) => r.name && !/open|free/i.test(String(r.text ?? ""))).map((r) => String(r.name));
        return box(
          <>
            {head("Pick your date")}
            <LensCalendar taken={taken} site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel") || "Send request"} thanks={text(c, "thanks") || "Thank you. We will reply shortly to confirm your date."} note={text(c, "note")} />
          </>,
          "book",
        );
      }
      return church(
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
          <div className="an-rv flex flex-col gap-4">
            <h2 className="hr-h m-0 text-[clamp(30px,4.4vw,40px)]">{text(c, "title") || "How can we pray for you?"}</h2>
            {text(c, "intro") && <p className="m-0 max-w-[440px] text-base leading-[1.6] md:text-lg" style={muted}><Words c={c} k="intro" /></p>}
          </div>
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel") || "Send request"} thanks={text(c, "thanks") || "Thank you. We are praying for you."} note={text(c, "note")} />
        </div>,
        "prayer",
      );
    }

    case "signup": {
      const title = text(c, "title", "Stay in the loop");
      const form = (compact: boolean) => <SignupForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Sign up")} thanks={text(c, "thanks", "Thank you. You are on the list.")} note={text(c, "note")} compact={compact} />;
      if (v === "band") return church(<ShelfBand c={c} title={title}>{form(false)}</ShelfBand>, "signup");
      if (v === "bar") {
        return church(
          <div className="hr-card an-rv flex flex-col gap-4 px-6 py-6 md:flex-row md:items-center md:gap-8 md:px-8">
            <div className="md:max-w-[300px]">
              <div className="hr-h text-[22px] !leading-[1.2]">{title}</div>
              {text(c, "intro") && <p className="mb-0 mt-1 text-[14px] leading-[1.5]" style={muted}><Words c={c} k="intro" /></p>}
            </div>
            <div className="min-w-0 flex-1">{form(true)}</div>
          </div>,
          "signup",
        );
      }
      return church(
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
          <div className="an-rv flex flex-col gap-3">
            <h2 className="hr-h m-0 text-[clamp(28px,4vw,38px)]">{title}</h2>
            {text(c, "intro") && <p className="m-0 max-w-[440px] text-base leading-[1.6] md:text-lg" style={muted}><Words c={c} k="intro" /></p>}
          </div>
          {form(false)}
        </div>,
        "signup",
      );
    }

    default:
      return undefined;
  }
}

/** The buttons each of these designs puts in its welcome. */
const WELCOME: Record<string, { first: string; second: string; page: string }> = {
  feast: { first: "Reserve a table", second: "See the menu", page: "menu" },
  muse: { first: "Book now", second: "See the lookbook", page: "lookbook" },
  salon: { first: "Book now", second: "See our prices", page: "services" },
  lens: { first: "Book a date", second: "See my work", page: "portfolio" },
};

/** The photographer openings, with this design's button words and colours. Each design words its hero its own way, so several keys are read. */
function Opening({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const v = section.variant;
  const usual = WELCOME[site.templateKey] ?? { first: "Get in touch", second: "See more", page: "about" };
  const row = items<Row>(c)[0];
  const headline = text(c, "headline").trim() || [text(c, "headlineStart"), text(c, "headlineEnd")].join(" ").trim() || text(c, "title").trim() || row?.title?.trim() || site.title;
  const intro = text(c, "intro") || text(c, "subtitle") || text(c, "text") || row?.text || "";
  const many = (Array.isArray(c.photos) && c.photos.length > 0 ? (c.photos as unknown[]) : items<Row>(c).map((r) => r.photo)).map((p) => safeUrl(p)).filter((p): p is string => !!p);
  const single = safeUrl(c.photo) ?? many[0] ?? "";
  const onPhoto = v !== "onephoto";
  const primary = <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel={usual.first} fallbackHref={bookHref(site)} className="anx-btn min-h-[52px] px-7 text-base font-bold" filled={onPhoto ? { ...accentBg, boxShadow: "0 0 0 1px rgba(255,255,255,.55)" } : accentBg} />;
  const secondary = <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel={usual.second} fallbackHref={pageHref(site, usual.page, `#${usual.page}`)} defaultLook="outline" arrow={false} className="anx-btn min-h-[52px] px-7 text-base font-bold" outline={{ borderColor: onPhoto ? "rgba(255,255,255,.6)" : "var(--an-line)" }} />;

  if (v === "justme") return <LensYou photo={single} name={text(c, "name").trim() || site.title} intro={intro} primary={primary} secondary={secondary} />;
  if (v === "camera") return <LensHero photos={many.length ? many : single ? [single] : []} headline={headline} intro={intro} primary={primary} secondary={secondary} still={!isOn(section, "animations")} />;
  return (
    <section id="top" className="pt-6 md:pt-10">
      <div className="grid items-stretch gap-7 md:grid-cols-2 md:gap-14">
        <div className="order-2 flex flex-col justify-end gap-5 md:order-1 md:pb-6">
          <h1 className="an-big m-0 text-[clamp(40px,6vw,80px)] leading-[1.04]">{headline}</h1>
          {intro && <p className="m-0 max-w-[440px] text-[18px] leading-[1.6]" style={muted}>{intro}</p>}
          <div className="flex flex-wrap gap-3">{primary}{secondary}</div>
        </div>
        <Photo src={single} label="your best photo" className="ln-tall order-1 rounded-[18px] md:order-2" />
      </div>
    </section>
  );
}

/** A welcome over one photo, over sliding photos, or above a row of photos. It reads whichever words the section holds. */
function Welcome({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const v = section.variant;
  const usual = WELCOME[site.templateKey] ?? { first: "Get in touch", second: "See more", page: "about" };
  const title = text(c, "headline").trim() || [text(c, "headlineStart"), text(c, "headlineEnd")].join(" ").trim() || text(c, "title", "Welcome");
  const many = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  // One photo is saved as "photo", several as "photos"; each look reads its own first and falls back to the other.
  const photos = v === "over" && c.photo ? [c.photo] : many.length ? many : c.photo ? [c.photo] : [];
  const onPhoto = v !== "strip";
  const words = (
    <>
      {text(c, "eyebrow") && <p className="m-0 mb-3 text-[13px] font-bold uppercase tracking-[.12em] opacity-90">{text(c, "eyebrow")}</p>}
      <h1 className={cn("an-big m-0 leading-[1.04]", v === "strip" ? "max-w-[1000px] text-[clamp(40px,8vw,92px)]" : "text-[clamp(36px,6vw,66px)]", v === "over" ? "mx-auto max-w-[820px]" : v === "slides" && "max-w-[660px]")}>{title}</h1>
      {text(c, "intro") && <p className={cn("mb-0 mt-5 max-w-[540px] text-[17px] leading-[1.6] opacity-85 md:text-lg", v === "over" && "mx-auto")}>{text(c, "intro")}</p>}
      <div className={cn("mt-8 flex flex-wrap gap-3", v === "over" && "justify-center")}>
        <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel={usual.first} fallbackHref={bookHref(site)} className="anx-btn min-h-[52px] px-7 text-base font-bold" filled={onPhoto ? { ...accentBg, boxShadow: "0 0 0 1px rgba(255,255,255,.55)" } : accentBg} />
        <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel={usual.second} fallbackHref={pageHref(site, usual.page, `#${usual.page}`)} defaultLook="outline" arrow={false} className="anx-btn min-h-[52px] px-7 text-base font-bold" outline={{ borderColor: onPhoto ? "rgba(255,255,255,.6)" : "var(--an-line)" }} />
      </div>
    </>
  );

  if (!onPhoto) {
    const shown = photos.slice(0, 4);
    return (
      <div className="pt-4 md:pt-8">
        {words}
        <div className="anx-row mt-10 md:mt-14">
          {Array.from({ length: Math.max(shown.length, 4) }).map((_, i) => <Photo key={i} src={shown[i]} label="your business" className="anx-round" />)}
        </div>
      </div>
    );
  }

  const url = safeUrl(photos[0]);
  return (
    <div className={cn("anx-cover relative flex min-h-[480px] overflow-hidden md:min-h-[600px]", heroEdge(c) ? "an-bleed" : "anx-round", v === "over" ? "items-center text-center" : "items-end")}>
      {v === "slides" ? (
        <HeroSlides photos={photos} slides={isOn(section, "slides")} className="absolute inset-0 size-full overflow-hidden" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        url && <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      <div aria-hidden="true" className="anx-shade" />
      <div className="relative z-[1] mx-auto w-full max-w-[1232px] px-6 py-12 md:px-12 md:py-16">{words}</div>
    </div>
  );
}
