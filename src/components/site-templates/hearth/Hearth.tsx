import Link from "next/link";
import { SignupSection } from "../shared/SignupSection";
import { anySection, isNewLook } from "../shared/AnySection";
import type { CSSProperties, ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./hearth.css";
import "../shared/site-player.css";
import { SitePlayerBar } from "../shared/SitePlayer";
import { isOn, items, pageHref, safeUrl, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { Words, WordsWith } from "./Words";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { ContactBand, SectionBand } from "../shared/band";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { footerOf, FooterLinks } from "../shared/footer";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { Icon, isIconKey } from "../shared/icons";
import { MapBox } from "../shared/MapBox";
import { ProductGrid } from "../shared/ProductGrid";
import { SiteMark } from "../shared/SiteMark";
import { Albums } from "./Albums";
import { BeliefsLayout, StoriesLayout } from "./WordsLayouts";
import { SignupForm } from "./SignupForm";
import { CtaBanner, FooterAlt, SocialLinks } from "./ClosingLayouts";
import { InvolvedLayout } from "./InvolvedLayouts";
import { EventsLayout } from "./EventsLayouts";
import { MissionLayout } from "./MissionLayouts";
import { StartLayout } from "./StartLayouts";
import { HeroOver, HeroSlideshow, HeroStrip } from "./HeroLayouts";
import { Books, type Book } from "./Books";
import { Messages, type Message } from "./Messages";
import { PrayerForm } from "./PrayerForm";
import { richFontClass } from "./richFonts";
import { hearthVars } from "./theme";
import { HeroTabs, SermonStack, BeliefsCarousel } from "./CornerstoneLayouts";
import { EventsFeature } from "./CornerstoneEvents";
import "./cornerstone.css";
import "./lumen.css";
import { LumenHero } from "./LumenHero";
import { LumenFooter } from "./LumenFooter";
import { EventsFloat, InvolvedIcons, type Team as LumenTeam } from "./LumenParts";
import "./beacon.css";
import { automaticLinks, customNav } from "./navItems";
import { NavButtons } from "./NavParts";
import { NavBar, type NavLayout } from "./NavBar";
import { MobileMenu, type MobileStyle } from "./MobileMenu";
import { navLook } from "./navLook";
import { BeaconHero, MissionMarquee, LatestSermon, MinistryNames } from "./BeaconParts";
import { BeaconFooter } from "./BeaconFooter";
import { ShelfFooter } from "./ShelfFooter";
import { ShelfAbout } from "./ShelfAbout";
import { ShelfHero } from "./ShelfHero";
import { TrustStrip } from "./ShelfParts";
import { ShelfBookPage } from "./ShelfBookPage";
import { ShelfGrid, Showcase } from "./ShelfBooks";
import { ShelfBundle, ShelfBand } from "./ShelfBlocks";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const pad = "pt-[64px] md:pt-[96px]";
const fill = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

/** Hearth: a calm, modern church website in light or dark, with a film grain behind everything. Draws one page of a published site. */
export function Hearth({ site, page, product, lookup, bookSlug }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean; bookSlug?: string }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const dark = site.mode !== "light";
  const cs = site.templateKey === "cornerstone";
  const lu = site.templateKey === "lumen";
  const bc = site.templateKey === "beacon";
  const first = page.sections[0];
  const layout: NavLayout = site.nav?.layout ?? "classic";
  const overPhoto = !cs && !bc && layout === "floating" && ["over", "slides"].includes(first?.variant ?? "");
  const clear = site.nav?.bg === "clear";
  // A see-through menu sits over the photo at the top of the page, when the page starts with one.
  const clearOver = clear && !cs && !bc && !lookup && !product && first?.type === "hero" && ["over", "slides"].includes(first.variant ?? "");
  const floating = !lookup && !product && first?.type === "hero" && ((cs && first.variant === "tabs") || (bc && first.variant === "night") || overPhoto || clearOver);
  const nl: NavLayout = layout === "floating" && !overPhoto ? "classic" : layout;

  return (
    <div className={cn("an-root hr-root", dark ? "hr-dark" : "hr-light", still && "an-still", cs && "cs-skin", lu && "lu-skin", bc && "bc-skin", site.templateKey === "shelf" && "sh-skin", site.nav?.mobile === "bottom" && "hr-mbar", richFontClass)} style={hearthVars(site) as CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <Announcement site={site} hide={bc && floating} />
        {floating ? null : <Header site={site} page={page} cs={cs} lu={lu} bc={bc} nl={nl} clear={clear} />}
        {lookup ? (
          <div className="an-wrap"><OrderLookup site={site.name} enabled={!site.basePath} /></div>
        ) : bookSlug ? (
          <div className="an-wrap"><ShelfBookPage site={site} slug={bookSlug} /></div>
        ) : product ? (
          <div className="an-wrap"><ProductPage site={site} product={product} /></div>
        ) : (
          page.sections.map((section, i) =>
            floating && i === 0 ? (
              <div key={section.id} className="cs-top" data-rz-section={section.id}><div className="cs-float"><Header site={site} page={page} cs={cs} lu={lu} bc={bc} nl={nl} clear={clear} over={clear} onDark={bc} /></div><Section section={section} site={site} first /></div>
            ) : (
              <div key={section.id} data-rz-section={section.id}><Section section={section} site={site} first={i === 0} /></div>
            ),
          )
        )}
        <Footer site={site} />
        <SitePlayerBar />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- pieces --------------------------------- */

/** A thin bar above everything with one short message and a link. It shows when the home page's welcome has words for it. */
function Announcement({ site, hide }: { site: PublishedSite; hide?: boolean }) {
  if (hide) return null;
  const c = headerContent(site);
  const words = text(c, "announcement").trim();
  if (!words) return null;
  return (
    <div className="hr-ann border-b" style={lineBorder}>
      <div className="an-wrap flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2.5 text-center text-[13px] font-semibold">
        <span>{words}</span>
        {text(c, "announcementLabel").trim() && <SiteButton site={site} c={c} labelKey="announcementLabel" fallbackLabel="" fallbackHref={pageHref(site, "visit", "#visit")} defaultLook="plain" className="hr-ann-link" arrow={false} />}
      </div>
    </div>
  );
}

function Logo({ site }: { site: PublishedSite }) {
  return (
    <span className="flex items-center gap-2.5 text-[19px] font-extrabold leading-none">
      <SiteMark site={site} />
    </span>
  );
}

function Header({ site, page, cs, lu, bc, nl = "classic", clear, over, onDark }: { site: PublishedSite; page: PublishedPage; cs?: boolean; lu?: boolean; bc?: boolean; nl?: NavLayout; clear?: boolean; over?: boolean; onDark?: boolean }) {
  const custom = customNav(site, page);
  const links = custom ? custom.links : automaticLinks(site, page);
  const menu = links.flatMap((l) => [l, ...l.children]);
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const look = navLook(site.nav);
  const buttons = (
    custom ? <NavButtons buttons={custom.buttons} /> : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel={site.templateKey === "shelf" ? "Books" : lu ? "Visit" : bc ? "Watch" : "Give"} fallbackHref={site.templateKey === "shelf" ? pageHref(site, "books", "#books") : lu ? pageHref(site, "visit", "#visit") : bc ? pageHref(site, "messages", "#watch") : pageHref(site, "give", "#give")} className="hr-btn min-h-[42px] !px-5" filled={fill} arrow={false} />
  );
  return (
    <div className={cn("hr-bar", look.className)} {...look.attrs} style={look.style}>
    <div className={cn("an-wrap", cs && "cs-pillhead", bc && "bc-head", onDark && "bc-over", nl === "pill" && "hr-nl-pill", (nl === "floating" || over) && "hr-fl", clear && "hr-clear")}>
      <NavBar
        layout={nl}
        logo={<Link href={slugHref(site, "")} className="no-underline"><Logo site={site} /></Link>}
        links={links}
        actions={
          <div className="flex items-center gap-2">
            {(site.pages.some((pg) => pg.sections.some((sec) => sec.type === "products")) || (site.products?.length ?? 0) > 0) && <BasketButton />}
            <span className={cn("contents", mm !== "strip" && mm !== "bottom" && "max-md:hidden")}>{buttons}</span>
            <MobileMenu style={mm} links={links} buttons={buttons} />
          </div>
        }
      />
      {mm === "strip" && menu.length > 1 && (
        <nav aria-label="Pages" className="hr-nav -mt-1 flex gap-5 overflow-x-auto pb-3 md:hidden">
          {menu.map((p) => <a key={p.key} href={p.href} className="whitespace-nowrap" {...(p.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{p.label}</a>)}
        </nav>
      )}
    </div>
    </div>
  );
}

/** A photo from the owner, or a placeholder where theirs will go. */
function Pic({ src, label, className, style, children }: { src?: unknown; label: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const url = safeUrl(src);
  return (
    <div className={cn("hr-pic", className)} style={style} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
      {children}
    </div>
  );
}

function Heading({ c, title, intro, right }: { c?: Record<string, unknown>; title: string; intro?: string; right?: ReactNode }) {
  return (
    <div className="an-rv mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9">
      <div>
        <h2 className="hr-h m-0 text-[clamp(30px,4.4vw,40px)]">{c ? <Words c={c} k="title" fallback={title} /> : title}</h2>
        {intro && <p className="mb-0 mt-2 text-base md:text-[17px]" style={muted}>{c ? <Words c={c} k="intro" fallback={intro} /> : intro}</p>}
      </div>
      {right}
    </div>
  );
}

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const cs = site.templateKey === "cornerstone";
  const lu = site.templateKey === "lumen";
  const bc = site.templateKey === "beacon";
  const give = pageHref(site, "give", "#give");
  const visit = pageHref(site, "visit", "#visit");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-2" : pad}>
      <SectionBand c={c} type={section.type}><div className="an-wrap">{children}</div></SectionBand>
    </section>
  );

  if (section.type === "rsvp" || section.type === "form") return <SignupSection section={section} site={site} />;

  switch (isNewLook(section, site.templateKey) ? "shared" : section.type) {
    case "hero":
      return site.templateKey === "shelf" && ["stack", "center", "author", "spotlight"].includes(section.variant) ? <ShelfHero section={section} site={site} /> : section.variant === "night" ? <BeaconHero section={section} site={site} /> : section.variant === "message" ? <LumenHero section={section} site={site} /> : section.variant === "tabs" ? <CsHero section={section} site={site} /> : section.variant === "over" ? <HeroOver section={section} site={site} /> : section.variant === "slides" ? <HeroSlideshow section={section} site={site} /> : section.variant === "strip" ? <HeroStrip section={section} site={site} /> : <Hero section={section} site={site} />;

    case "steps": {
      const steps = items<{ icon?: string; title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Start here")} intro={text(c, "intro", "Not sure where to begin? These are good first steps.")} />
          {["compact", "row", "list"].includes(section.variant) ? <StartLayout steps={steps} layout={section.variant} rail={isOn(section, "rail")} /> : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {steps.map((s, i) => (
              <div key={i} className="hr-card hr-lift an-rv p-7 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full" style={{ background: "var(--an-card2)", color: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)" }}>
                  {isIconKey(s.icon) ? <Icon name={s.icon} size={24} /> : <span className="text-lg font-extrabold">{i + 1}</span>}
                </span>
                <div className="mt-3.5 text-xl font-bold"><Words c={s} k="title" /></div>
                <div className="mt-1.5 text-[15px] leading-[1.5]" style={muted}><Words c={s} k="text" /></div>
              </div>
            ))}
          </div>}
        </>,
        "new",
      );
    }

    case "services": {
      if (section.variant === "offer") return anySection(section, site, wrap);
      const rows = items<{ label?: string; value?: string }>(c);
      if (site.templateKey === "shelf" && ["trust", "cards", "numbers"].includes(section.variant)) return wrap(<TrustStrip rows={rows} look={section.variant} />);
      return wrap(
        <div className="grid gap-4 md:grid-cols-3">
          {rows.map((r, i) => (
            <div key={i} className="hr-card an-rv px-6 py-5">
              <div className="text-xs font-extrabold tracking-[.08em]" style={{ color: "var(--hr-acc)" }}>{String(r.label ?? "").toUpperCase()}</div>
              <div className="hr-h mt-1 text-2xl">{r.value}</div>
            </div>
          ))}
        </div>,
      );
    }

    case "about": {
      if (site.templateKey === "shelf" && (section.variant === "card" || section.variant === "book")) return wrap(<ShelfAbout c={c} site={site} look={section.variant} />, "about");
      if (section.variant === "marquee") return <section id="about" className={first ? "pt-2" : pad}><MissionMarquee c={c} site={site} moving={isOn(section, "animations")} /></section>;
      if (["split", "band", "photoquote"].includes(section.variant)) return wrap(<MissionLayout c={c} site={site} layout={section.variant} />, "about");
      return wrap(
        <div className="hr-card an-rv px-6 py-12 text-center md:px-10 md:py-14">
          <div className="text-sm font-extrabold uppercase tracking-[.08em]" style={{ color: "var(--hr-acc2)" }}><Words c={c} k="eyebrow" fallback={"Our mission"} /></div>
          <div className="hr-h mx-auto mb-6 mt-3.5 max-w-[760px] text-[clamp(24px,3.4vw,32px)] !leading-[1.3]">{text(c, "title", text(c, "text"))}</div>
          {text(c, "text") && text(c, "title") && <p className="mx-auto mb-6 mt-0 max-w-[620px] text-base leading-[1.65]" style={muted}><Words c={c} k="text" /></p>}
          {text(c, "buttonLabel") && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Learn more" fallbackHref={pageHref(site, "about", "#about")} className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />}
        </div>,
        "about",
      );
    }

    case "sermons": {
      const list = items<Message>(c);
      return wrap(
        <>
          {section.variant === "latest" ? null : <Heading c={c} title={text(c, "title", "Messages")} intro={text(c, "intro", "Watch or listen, wherever you are.")} />}
          {section.variant === "latest" ? <LatestSermon list={list} c={c} site={site} /> : section.variant === "stack" ? (
            <>
              <SermonStack list={list} moving={isOn(section, "animations")} />
              <div className="mt-4 text-center"><a href={pageHref(site, "messages", "#watch")} className="hr-btn">All messages</a></div>
            </>
          ) : (
            <Messages list={list} layout={section.variant ?? "featured"} allHref={pageHref(site, "messages", "#watch")} />
          )}
        </>,
        "watch",
      );
    }

    case "albums":
      return (
        <Albums
          site={site}
          layout={section.variant ?? "cards"}
          render={(body) => wrap(<><Heading c={c} title={text(c, "title", "Photos")} intro={text(c, "intro", "Moments from our services and events.")} />{body}</>, "photos")}
        />
      );

    case "books": {
      const list = items<Book>(c);
      if (site.templateKey === "shelf" && section.variant === "showcase") return wrap(<Showcase c={c} site={site} />, "find");
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", site.templateKey === "shelf" ? "Books" : "Sermon books")} intro={text(c, "intro", site.templateKey === "shelf" ? "Read a free sample, or get the whole book." : "Messages you can read, keep and share.")} />
          {site.templateKey === "shelf" && section.variant === "grid" ? <ShelfGrid list={list} look={isOn(section, "lookinside")} basePath={site.basePath ?? ""} /> : <Books list={list} layout={section.variant ?? "shelf"} />}
        </>,
        "books",
      );
    }

    case "events": {
      const events = items<{ day?: string; month?: string; name?: string; time?: string; place?: string; text?: string; photo?: string; photosUrl?: string }>(c);
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Upcoming events")} intro={text(c, "intro")} right={section.variant === "float" ? <a href={pageHref(site, "events", "#events")} className="hr-btn hr-btn-fill">All events</a> : undefined} />
          {section.variant === "float" ? <EventsFloat events={events} visit={visit} rail={isOn(section, "rail")} /> : section.variant === "feature" ? <EventsFeature events={events} visit={visit} /> : ["three", "rows", "slide"].includes(section.variant) ? <EventsLayout events={events} layout={section.variant} visit={visit} rail={isOn(section, "rail")} /> : <div className="grid gap-5">
            {events.map((e, i) => (
              <div key={i} className="hr-card an-rv flex flex-wrap overflow-hidden">
                <div className="flex-[1_1_380px] p-7 md:p-9">
                  <a href={visit} className="block text-inherit no-underline">
                    <div className="hr-h text-2xl"><Words c={e} k="name" /></div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {e.place && <span className="hr-chip" style={{ borderColor: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)", color: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)" }}><Words c={e} k="place" /></span>}
                      {(e.day || e.month) && <span className="hr-chip">{[e.day, e.month].filter(Boolean).join(" ")}</span>}
                      {e.time && <span className="hr-chip"><Words c={e} k="time" /></span>}
                    </div>
                    {e.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={muted}><Words c={e} k="text" /></p>}
                  </a>
                  {safeUrl(e.photosUrl) && <a href={safeUrl(e.photosUrl) ?? undefined} className="hr-btn mt-5">See photos</a>}
                </div>
                <Pic src={e.photo} label={e.name ?? "event"} className="min-h-[220px] flex-[1_1_380px]" />
              </div>
            ))}
          </div>}
        </>,
        "events",
      );
    }

    case "ministries": {
      const groups = items<{ name?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Get involved")} intro={text(c, "intro", "There is a place for you to serve.")} />
          {section.variant === "names" ? <MinistryNames teams={groups} visit={visit} /> : section.variant === "icons" ? <InvolvedIcons teams={groups as LumenTeam[]} visit={visit} /> : ["tabs", "quad", "rows"].includes(section.variant) ? <InvolvedLayout teams={groups} layout={section.variant} visit={visit} /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g, i) => (
              <a key={i} href={visit} className="hr-card hr-lift an-rv overflow-hidden no-underline">
                <Pic src={g.photo} label={g.name ?? "group"} className="h-[170px]" />
                <div className="px-5 pb-5 pt-4">
                  <div className="text-lg font-bold"><Words c={g} k="name" /></div>
                  <div className="mt-1 text-sm leading-[1.5]" style={muted}><Words c={g} k="text" /></div>
                </div>
              </a>
            ))}
          </div>}
        </>,
        "groups",
      );
    }

    case "team": {
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Our pastors")} intro={text(c, "intro")} />
          {section.variant === "split" ? (
            <div className="grid gap-6 md:gap-8">
              {people.map((p, i) => (
                <div key={i} className="an-rv grid items-stretch gap-5 md:grid-cols-[1fr_1.15fr] md:gap-8">
                  <Pic src={p.photo} label={p.name ?? "pastor"} className="min-h-[300px] md:min-h-[440px] !rounded-[26px]" />
                  <div className="hr-card flex flex-col justify-center p-7 md:p-10">
                    <div className="text-xs font-extrabold tracking-[.12em]" style={{ color: "var(--hr-acc)" }}>{String(p.role ?? "").toUpperCase()}</div>
                    <div className="hr-h mt-2 text-[clamp(26px,3.4vw,34px)]"><Words c={p} k="name" /></div>
                    {String(p.text ?? "").split(/\n{2,}/).filter(Boolean).map((para, j) => <p key={j} className="mb-0 mt-4 text-base leading-[1.7]" style={muted}>{para}</p>)}
                  </div>
                </div>
              ))}
            </div>
          ) : <div className="grid gap-5">
            {people.map((p, i) => (
              <div key={i} className="hr-card an-rv flex flex-wrap overflow-hidden">
                <Pic src={p.photo} label={p.name ?? "pastor"} className="min-h-[260px] flex-[1_1_320px]" />
                <div className="flex flex-[1_1_420px] flex-col justify-center p-7 md:p-10">
                  <div className="hr-h text-[26px]"><Words c={p} k="name" /></div>
                  <div className="mt-1 text-[15px] font-bold" style={{ color: "var(--hr-acc)" }}><Words c={p} k="role" /></div>
                  <p className="mb-0 mt-4 text-base leading-[1.65]" style={muted}><Words c={p} k="text" /></p>
                </div>
              </div>
            ))}
          </div>}
        </>,
        "team",
      );
    }

    case "give": {
      const cards = items<{ title?: string; text?: string }>(c);
      const href = safeUrl(c.giveLink) ?? give;
      return wrap(
        <div className="an-rv rounded-[26px] px-6 py-10 md:px-11 md:py-12" style={{ background: "var(--hr-acc)", color: "var(--hr-onacc)" }}>
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex-[1_1_420px]">
              <div className="hr-h text-[clamp(28px,4vw,34px)]"><Words c={c} k="title" fallback={"Give to what God is doing here"} /></div>
              <p className="mb-0 mt-2.5 text-[17px] leading-[1.5]"><Words c={c} k="text" /></p>
            </div>
            <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Give now" fallbackHref={href} className="hr-btn min-h-[52px] !px-8 !text-base" outline={{ borderColor: "var(--hr-onacc)", color: "var(--hr-onacc)" }} defaultLook="outline" arrow={false} />
          </div>
          {cards.length > 0 && (
            <div className="mt-7 grid gap-3 md:grid-cols-3">
              {cards.map((g, i) => (
                <div key={i} className="rounded-[18px] border p-5" style={{ borderColor: "color-mix(in srgb, var(--hr-onacc) 30%, transparent)" }}>
                  <strong className="text-lg"><Words c={g} k="title" /></strong>
                  <div className="mt-1 text-sm opacity-85"><Words c={g} k="text" /></div>
                  {Boolean((g as Record<string, unknown>).number) && <div className="mt-1 text-sm font-bold">{["number", "bank", "holder"].map((k) => (g as Record<string, unknown>)[k]).filter(Boolean).join(" · ")}</div>}
                </div>
              ))}
            </div>
          )}
        </div>,
        "give",
      );
    }

    case "booking":
      return wrap(
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
          <div className="flex flex-col gap-4">
            <h2 className="hr-h an-rv m-0 text-[clamp(30px,4.4vw,40px)]"><Words c={c} k="title" fallback={"How can we pray for you?"} /></h2>
            <p className="m-0 max-w-[440px] text-base leading-[1.6] md:text-lg" style={muted}><Words c={c} k="intro" /></p>
          </div>
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send request")} thanks={text(c, "thanks", "Thank you. We are praying for you.")} note={text(c, "note", "No account needed.")} />
        </div>,
        "prayer",
      );

    case "reviews": {
      const stories = items<{ name?: string; text?: string; role?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Their stories")} />
          {section.variant === "quote" || section.variant === "wall" ? <StoriesLayout stories={stories} layout={section.variant} /> : <div className="grid gap-5 md:grid-cols-3">
            {stories.map((s, i) => (
              <figure key={i} className="hr-card an-rv m-0 flex flex-col gap-3.5 p-7">
                <span className="font-serif text-[48px] leading-[.6]" style={{ color: "var(--hr-acc)" }} aria-hidden="true">“</span>
                <blockquote className="m-0 text-[17px] font-medium leading-[1.6]"><Words c={s} k="text" /></blockquote>
                <figcaption className="flex items-center gap-3 text-sm" style={muted}>
                  {safeUrl(s.photo) && <Pic src={s.photo} label={s.name ?? "member"} className="size-11 flex-none rounded-full" />}
                  <span><strong style={{ color: "var(--an-tx)" }}><Words c={s} k="name" /></strong>{s.role ? ` · ${s.role}` : ""}</span>
                </figcaption>
              </figure>
            ))}
          </div>}
        </>,
      );
    }

    case "faq": {
      const faqs = items<{ q?: string; a?: string }>(c);
      if (section.variant === "carousel") return wrap(<><Heading c={c} title={text(c, "title", "What we believe")} intro={text(c, "intro")} /><BeliefsCarousel beliefs={faqs} /></>, "beliefs");
      if (section.variant === "beliefs") return wrap(<BeliefsLayout title={text(c, "title", "What we believe")} beliefs={faqs} />);
      return wrap(
        <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-14">
          <h2 className="hr-h an-rv mb-6 mt-0 text-[clamp(30px,4.4vw,40px)] md:mb-0"><Words c={c} k="title" fallback={"New here?"} /></h2>
          <div className="flex flex-col gap-3">
            {faqs.map((f, i) => (
              <details key={i} open={i === 0} className="hr-faq hr-card px-5 md:px-6">
                <summary className="flex min-h-[64px] items-center justify-between gap-3 text-base font-bold md:text-[18px]">
                  <span><Words c={f} k="q" /></span>
                  <span className="hr-plus flex size-8 flex-none items-center justify-center rounded-full text-xl" style={{ background: "var(--an-card2)" }} aria-hidden="true">+</span>
                </summary>
                <p className="m-0 max-w-[620px] pb-5 text-base leading-[1.65]" style={muted}><Words c={f} k="a" /></p>
              </details>
            ))}
          </div>
        </div>,
      );
    }

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "visit");

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = photos.length ? photos.slice(0, 5) : [null, null, null, null, null];
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Photos")} intro={text(c, "intro", "Moments from our services and events.")} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr] md:grid-rows-[200px_200px]">
            {shown.map((p, i) => (
              <Pic key={i} src={p} label="church life" className={cn("an-rv h-[160px] rounded-2xl md:h-auto", i === 0 && "col-span-2 h-[220px] md:col-span-1 md:row-span-2 md:rounded-[20px]")} />
            ))}
          </div>
        </>,
        "photos",
      );
    }

    case "products": {
      const { list: all, all: isAll } = productsFor(site, c, section.id);
      const limit = Math.max(1, Math.min(Number(c.count) || 12, 24));
      return wrap(
        <>
          <Heading c={c} title={text(c, "title", "Shop")} intro={text(c, "intro")} />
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

    case "cta":
      if (site.templateKey === "shelf" && section.variant === "bundle") return wrap(<ShelfBundle c={c} site={site} />, "bundle");
      return wrap(<div className={cs ? "cs-dark" : lu ? "lu-dark" : bc ? "bc-dark" : undefined}><CtaBanner c={c} site={site} variant={section.variant} /></div>, "join");

    case "social":
      return wrap(<SocialLinks c={c} site={site} layout={section.variant} />, "follow");

    case "signup": {
      const signupTitle = text(c, "title", "Stay in the loop");
      const form = (compact: boolean) => <SignupForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Sign up")} thanks={text(c, "thanks", "Thank you. You are on the list.")} note={text(c, "note")} compact={compact} />;
      if (site.templateKey === "shelf" && section.variant === "band") return wrap(<ShelfBand c={c} title={signupTitle}>{form(false)}</ShelfBand>, "signup");
      if (section.variant === "split") {
        return wrap(
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div className="an-rv flex flex-col gap-3">
              <h2 className="hr-h m-0 text-[clamp(28px,4vw,38px)]">{signupTitle}</h2>
              {text(c, "intro") && <p className="m-0 max-w-[440px] text-base leading-[1.6] md:text-lg" style={muted}><Words c={c} k="intro" /></p>}
            </div>
            {form(false)}
          </div>,
          "signup",
        );
      }
      if (section.variant === "bar") {
        return wrap(
          <div className="hr-card an-rv flex flex-col gap-4 px-6 py-6 md:flex-row md:items-center md:gap-8 md:px-8">
            <div className="md:max-w-[300px]">
              <div className="hr-h text-[22px] !leading-[1.2]">{signupTitle}</div>
              {text(c, "intro") && <p className="mb-0 mt-1 text-[14px] leading-[1.5]" style={muted}><Words c={c} k="intro" /></p>}
            </div>
            <div className="flex-1">{form(true)}</div>
          </div>,
          "signup",
        );
      }
      return wrap(
        <div className="hr-card an-rv flex flex-col items-center gap-3 px-6 py-12 text-center md:px-10 md:py-14">
          <h2 className="hr-h m-0 text-[clamp(28px,4vw,38px)]"><Words c={c} k="title" fallback={"Stay in the loop"} /></h2>
          {text(c, "intro") && <p className="m-0 mb-3 max-w-[520px] text-base leading-[1.6] md:text-lg" style={muted}><Words c={c} k="intro" /></p>}
          {form(false)}
        </div>,
        "signup",
      );
    }

    case "text":
      return wrap(<p className="hr-h an-rv m-0 max-w-[1000px] text-[clamp(26px,4vw,44px)]"><Words c={c} k="text" /></p>);

    default:
      return anySection(section, site, wrap);
  }
}

/* --------------------------------- sections -------------------------------- */

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  const [p1, p2] = [photos[0] ?? c.photo, photos[1]];
  const end = text(c, "headlineEnd", "Stay and belong.").trim().split(/\s+/);
  const lastWord = end.length > 1 ? end.pop() : null;
  const firstWord = end.length > 1 ? end.shift() : null;

  return (
    <section id="top" className="relative overflow-hidden">
      <div aria-hidden="true" className="hr-glow" style={{ left: -180, top: 40, width: 520, height: 520, background: "radial-gradient(circle, var(--hr-acc) 0%, transparent 68%)", opacity: "var(--hr-glow)" } as CSSProperties} />
      <div aria-hidden="true" className="hr-glow" style={{ right: -120, top: -60, width: 620, height: 620, background: "radial-gradient(circle, var(--hr-acc2) 0%, transparent 68%)", opacity: "var(--hr-glow2)" } as CSSProperties} />
      <div aria-hidden="true" className="hr-specks" />
      <div className="an-wrap relative">
        <div className="flex flex-wrap items-center gap-10 pb-16 pt-8 md:pb-24 md:pt-14">
          <div className="flex-[1_1_440px]">
            <h1 className="hr-h m-0 text-[clamp(40px,7vw,60px)] !leading-[1.06]">
              <Words c={c} k="headlineStart" fallback="Come as you are." />{" "}
              <WordsWith c={c} k="headlineEnd">
                {firstWord && <span style={{ color: "var(--hr-acc)" }}>{firstWord} </span>}
                {end.join(" ")}
                {lastWord && <> <span style={{ color: "var(--hr-acc2)" }}>{lastWord}</span></>}
              </WordsWith>
            </h1>
            {text(c, "intro") && <p className="mb-0 mt-5 max-w-[480px] text-lg leading-[1.6]" style={muted}><Words c={c} k="intro" /></p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Plan your visit" fallbackHref={visit} className="hr-btn" filled={fill} arrow={false} />
              <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Watch a message" fallbackHref={pageHref(site, "messages", "#watch")} defaultLook="outline" className="hr-btn" outline={{ borderColor: "var(--hr-btnline)" }} arrow={false} />
            </div>
          </div>
          <div className="relative h-[330px] flex-[1_1_420px] md:h-[430px]">
            <Pic src={p1} label="your church" className="absolute right-0 top-0 h-[230px] w-[68%] rounded-[20px] md:h-[300px]" style={{ transform: "rotate(2.5deg)" }} />
            <Pic src={p2} label="your church family" className="absolute bottom-0 left-0 h-[190px] w-[62%] rounded-[20px] md:h-[240px]" style={{ transform: "rotate(-2deg)", border: "6px solid var(--an-bg)" }} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Cornerstone's welcome: one photo behind the words, with Welcome, Latest and Upcoming tabs. The latest message and next event come from the site's own sections. */
function CsHero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const all = site.pages.flatMap((p) => p.sections);
  const msg = items<Message>(all.find((s) => s.type === "sermons")?.content ?? {})[0];
  const ev = items<{ day?: string; month?: string; name?: string; time?: string; place?: string; text?: string }>(all.find((s) => s.type === "events")?.content ?? {})[0];
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  const visit = pageHref(site, "visit", "#visit");
  const white = { background: "#FFFFFF", color: "#232322", borderColor: "#FFFFFF" } as const;

  return (
    <HeroTabs
      eyebrow={text(c, "eyebrow") ? <Words c={c} k="eyebrow" /> : null}
      title={<>{text(c, "headlineStart", "Built on Christ,") && <Words c={c} k="headlineStart" fallback="Built on Christ," />}{text(c, "headlineStart", "Built on Christ,") && text(c, "headlineEnd", "open to everyone.") ? "\n" : ""}{text(c, "headlineEnd", "open to everyone.") && <Words c={c} k="headlineEnd" fallback="open to everyone." />}</>}
      intro={text(c, "intro") ? <Words c={c} k="intro" /> : null}
      buttons={
        <>
          <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Plan your visit" fallbackHref={visit} className="hr-btn" filled={white} arrow={false} />
          <SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="Watch a message" fallbackHref={pageHref(site, "messages", "#watch")} defaultLook="outline" className="hr-btn" outline={{ borderColor: "rgba(255,255,255,.55)", color: "#FFFFFF" }} arrow={false} />
        </>
      }
      photo={safeUrl(photos[0] ?? c.photo)}
      latest={msg?.title ? { title: msg.title, speaker: msg.speaker, date: msg.date, videoUrl: msg.videoUrl } : null}
      upcoming={ev?.name ? { name: ev.name, when: [[ev.day, ev.month].filter(Boolean).join(" "), ev.time].filter(Boolean).join(" · "), place: ev.place, text: ev.text } : null}
      watchHref={pageHref(site, "messages", "#watch")}
      eventsHref={pageHref(site, "events", "#events")}
      moving={isOn(section, "animations")}
    />
  );
}

function Visit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Service times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  const directions = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;

  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col gap-5">
        <h2 className="hr-h an-rv m-0 text-[clamp(30px,4.4vw,40px)]"><Words c={c} k="title" fallback={"Plan your visit"} /></h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="hr-btn" filled={fill} arrow={false} />}
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="hr-btn">Message us</a>}
        </div>
        {text(c, "note") && <span className="text-[13px]" style={muted}><Words c={c} k="note" /></span>}
      </div>
      <MapBox address={address} className="rounded-[24px]" height="clamp(260px, 40vw, 440px)" />
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const layout = site.footer?.layout;
  if (site.templateKey === "shelf" && layout !== "centered" && layout !== "big") return <ShelfFooter site={site} logo={<Logo site={site} />} />;
  if (site.templateKey === "beacon" && layout !== "centered" && layout !== "big") return <BeaconFooter site={site} logo={<Logo site={site} />} />;
  if (site.templateKey === "lumen" && layout !== "centered" && layout !== "big") return <LumenFooter site={site} logo={<Logo site={site} />} />;
  if (layout === "centered" || layout === "big") return <FooterAlt site={site} layout={layout} />;
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const photoPage = site.pages.find((p) => p.sections.some((s) => s.type === "albums"));
  const { phone, email, address, hours } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);
  const head = "text-sm font-extrabold";

  return (
    <footer className="mt-[64px] border-t md:mt-[96px]" style={{ ...lineBorder, background: "var(--an-card2)", ...ft.style }}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-8 py-11 md:grid-cols-[1.6fr_repeat(var(--fc),1fr)] md:gap-8" style={ft.grid}>
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <Logo site={site} />
          {ft.tagline && <p className="m-0 text-sm leading-[1.7]" style={muted}>{ft.tagline}</p>}
          {(address || hours) && <p className="m-0 text-sm leading-[1.7]" style={muted}>{[address, hours].filter(Boolean).join(" · ")}</p>}
        </div>
        {ft.showMenu && (
          <div className="flex flex-col gap-2.5 text-sm" style={muted}>
            <strong className={head} style={{ color: "var(--an-tx)" }}>Explore</strong>
            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
            {photoPage && <a href={`${slugHref(site, photoPage.slug)}#photos`} className="no-underline">Photos</a>}
            {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="no-underline">Check an order</a>}
          </div>
        )}
        {ft.showSocial && (
          <div className="flex flex-col gap-2.5 text-sm" style={muted}>
            <strong className={head} style={{ color: "var(--an-tx)" }}>Follow</strong>
            {site.social.length === 0 && <span>—</span>}
            {site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
          </div>
        )}
        {ft.showContact && (
          <div className="col-span-2 flex flex-col gap-2.5 text-sm md:col-span-1" style={muted}>
            <strong className={head} style={{ color: "var(--an-tx)" }}>Contact</strong>
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
            {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
          </div>
        )}
      </div>
      {ft.links.length > 0 && <FooterLinks links={ft.links} />}
      <div className="an-wrap flex justify-between pb-8 text-[13px]" style={muted}>
        <span>{ft.copyright}</span>
        {ft.credit && <a href={ft.credit.url} className="no-underline">{ft.credit.text}</a>}
      </div>
    </footer>
  );
}
