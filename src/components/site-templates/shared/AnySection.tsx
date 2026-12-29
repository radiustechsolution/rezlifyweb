import type { ReactNode } from "react";
import { getSiteAlbums, type PublishedSection, type PublishedSite, type SiteAlbum } from "@/lib/server/sites";
import { chatHref, items, linkFor, pageHref, productsFor, safeUrl, text, youtubeThumb } from "../anchor/helpers";
import { BookingForm } from "../studio/BookingForm";
import { SignupForm } from "../hearth/SignupForm";
import { Heading, Menu, Photo, Pricing, Stats, Team } from "./blocks";
import { SeeAll, SiteButton, hasSeeAll } from "./btn";
import { MapBox } from "./MapBox";
import { BeforeAfter, changesOf, Listings, listingsOf, momentsOf, Timeline } from "./ShowSections";
import { Audio, Countdown, Downloads, episodesOf, filesOf } from "./MediaSections";
import { News, Policy, pointsOf, postsOf, Projects, projectsOf } from "./PostSections";
import { Branches, branchesOf, clipsOf, Hours, hoursOf, Videos } from "./MoreSections";
import { PlayVideo } from "./PlayVideo";
import { ProductGrid } from "./ProductGrid";
import { Brands, Categories, FlashSale, Promos } from "./store-blocks";
import { Announcement, Careers, noticeOver, noticesOf } from "./NoticeSections";
import { Booking, FindUs, Give } from "./VisitSections";
import { FeatureProducts } from "./FreshClient";
import { CategoryRows, MenuByGroup, MenuThumbs, NumbersBand, NumbersBeside, PricingOpen, PricingPhoto, PromoStack, TextColumns } from "./FreshLooks";
import { borrows } from "@/lib/borrowed-looks";
import { borrowedLook } from "./Borrowed";
import { homeLook, isHomeLook } from "./Homes";
import "./any.css";

/**
 * The sections a design has no look of its own for. Every design hands those here, so any section can be added to
 * any design. They take the design's colours (--an-*) and its heading lettering (an-big).
 */

type Content = Record<string, unknown>;
type Wrap = (children: ReactNode, id?: string) => ReactNode;

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;

const contactHref = (site: PublishedSite) => pageHref(site, "contact", "#contact");

const bookHref = (site: PublishedSite, service?: string) => {
  const base = pageHref(site, "book", contactHref(site));
  if (!service) return base;
  const [path, hash] = base.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}service=${encodeURIComponent(service)}${hash ? `#${hash}` : ""}`;
};

/** Where "Ask about this" goes: the owner's WhatsApp with the question written, or else chat on Rezlify. */
const askHref = (site: PublishedSite, name: string) => {
  const digits = (site.contact.whatsapp ?? "").replace(/\D/g, "");
  if (!digits) return chatHref(site);
  return `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}?text=${encodeURIComponent(`Hello, I'm asking about: ${name}`)}`;
};

/** The columns of a card grid: one on a phone, then as many as fit. */
const grid = (min: number) => ({ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))` });

/** The looks of giving, the map and the booking form that only this file draws. Designs with their own version hand these here. */
const NEW_LOOKS: Record<string, string[]> = { give: ["accounts", "photo", "band"], map: ["card", "split", "big"], booking: ["centred", "photo", "choose"], logos: ["grid", "moving", "beside"], products: ["feature"], categories: ["rows"], promos: ["stack"], text: ["columns"], pricing: ["photo", "open"], stats: ["beside", "band"], menu: ["thumbs", "tabs"] };
/** A look the design has no drawing of its own for: one made for every design, or one borrowed from another design. */
export const isNewLook = (section: PublishedSection, template?: string): boolean => (NEW_LOOKS[section.type]?.includes(section.variant) ?? false) || isHomeLook(section) || borrows(template, section.type, section.variant);

export function anySection(section: PublishedSection, site: PublishedSite, wrap: Wrap): ReactNode {
  const c = section.content;
  const variant = section.variant;
  const preview = Boolean(site.basePath);
  const box: Wrap = (children, id) => wrap(<div className="anx">{children}</div>, id);
  /** A section with nothing in it yet shows no empty space on the live website; the builder says what to add. */
  const empty = (title: string, words: string, id?: string) =>
    preview
      ? box(
          <>
            <Heading title={title} />
            <div className="anx-card anx-hint">{words}</div>
          </>,
          id,
        )
      : null;

  const home = homeLook(section, site, wrap);
  if (home !== undefined) return home;

  const borrowed = borrowedLook(section, site, wrap);
  if (borrowed !== undefined) return borrowed;

  switch (section.type) {
    case "listings": {
      if (listingsOf(c).length === 0) return empty(text(c, "title", "Available now"), "Add what you have for sale or rent and it shows here.", "listings");
      return box(<Listings c={c} variant={variant} ask={(name) => askHref(site, name)} />, "listings");
    }

    case "announcement": {
      if (noticesOf(c).length === 0) return empty(text(c, "title", "Announcement"), "Write your announcement and it shows here.", "announcement");
      if (noticeOver(c)) return preview ? empty("Announcement", "The date to take this down has passed, so visitors no longer see it.", "announcement") : null;
      return box(<Announcement c={c} variant={variant} site={site} preview={preview} />, "announcement");
    }

    case "careers": {
      const apply = (title: string) => {
        const digits = (site.contact.whatsapp ?? "").replace(/\D/g, "");
        return digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}?text=${encodeURIComponent(`Hello, I'm applying for: ${title}`)}` : chatHref(site);
      };
      return box(<Careers c={c} variant={variant} site={site} apply={apply} contact={contactHref(site)} />, "careers");
    }

    case "timeline": {
      if (momentsOf(c).length === 0) return empty(text(c, "title", "Our story"), "Add the years that matter and they show here.", "timeline");
      return box(<Timeline c={c} variant={variant} />, "timeline");
    }

    case "beforeafter": {
      if (changesOf(c).length === 0) return empty(text(c, "title", "Before and after"), "Add a before photo and an after photo and they show here.", "beforeafter");
      return box(<BeforeAfter c={c} variant={variant} />, "beforeafter");
    }

    case "audio": {
      if (episodesOf(c).length === 0) return empty(text(c, "title", "Listen"), "Add an episode with its audio and it shows here.", "audio");
      return box(<Audio c={c} variant={variant} />, "audio");
    }

    case "downloads": {
      if (filesOf(c).length === 0) return empty(text(c, "title", "Downloads"), "Add a file in this section and it shows here.", "downloads");
      return box(<Downloads c={c} variant={variant} />, "downloads");
    }

    case "countdown": {
      if (!Number.isFinite(Date.parse(text(c, "endsAt")))) return empty(text(c, "title", "Coming soon"), "Choose the date and time to count down to.", "countdown");
      return box(<Countdown c={c} variant={variant} site={site} contact={contactHref(site)} />, "countdown");
    }

    case "news": {
      if (postsOf(c).length === 0) return empty(text(c, "title", "News"), "Add your posts in this section and they show here.", "news");
      return box(<News c={c} variant={variant} />, "news");
    }

    case "projects": {
      if (projectsOf(c).length === 0) return empty(text(c, "title", "Our work"), "Add your projects in this section and they show here.", "projects");
      return box(<Projects c={c} variant={variant} />, "projects");
    }

    case "policy": {
      if (pointsOf(c).length === 0) return empty(text(c, "title", "Privacy policy"), "Write under each heading and it shows here.", "policy");
      return box(<Policy c={c} variant={variant} id={section.id} />, "policy");
    }

    case "video": {
      if (clipsOf(c).length === 0) return empty(text(c, "title", "Watch"), "Add a video link in this section and it shows here.", "video");
      return box(<Videos c={c} variant={variant} />, "video");
    }

    case "hours": {
      if (hoursOf(c).length === 0) return empty(text(c, "title", "Opening hours"), "Add your days and times in this section and they show here.", "hours");
      return box(<Hours c={c} variant={variant} site={site} />, "hours");
    }

    case "branches": {
      if (branchesOf(c).length === 0) return empty(text(c, "title", "Our branches"), "Add your branches in this section and they show here.", "branches");
      return box(<Branches c={c} variant={variant} />, "branches");
    }

    case "services": {
      const rows = items<{ name?: string; title?: string; label?: string; text?: string; value?: string; price?: string; photo?: string }>(c);
      const title = text(c, "title", "Our services");
      if (rows.length === 0) return empty(title, "Add your services in this section and they show here.", "services");
      return box(
        <>
          <Heading title={title} intro={text(c, "intro")} />
          <div className="grid gap-3 md:gap-5" style={grid(260)}>
            {rows.map((r, i) => (
              <article key={i} className="anx-card an-rv flex flex-col overflow-hidden">
                {safeUrl(r.photo) && <Photo src={r.photo} label={r.name ?? "service"} className="aspect-[4/3] w-full" />}
                <div className="flex flex-1 flex-col gap-2 p-5 md:p-6">
                  <h3 className="an-big m-0 text-[21px] leading-tight">{r.name || r.title || r.label}</h3>
                  {(r.text || r.value) && <p className="m-0 whitespace-pre-line text-[15px] leading-[1.6]" style={muted}>{r.text || r.value}</p>}
                  {r.price && <strong className="mt-auto pt-1 text-[17px]" style={act}>{r.price}</strong>}
                </div>
              </article>
            ))}
          </div>
        </>,
        "services",
      );
    }

    case "team": {
      if (items(c).length === 0) return empty(text(c, "title", "Meet the team"), "Add people in this section and they show here.", "team");
      return box(<Team c={c} variant={variant} card="anx-card" />, "team");
    }

    case "pricing": {
      if (items(c).length === 0) return empty(text(c, "title", "Prices"), "Add your prices in this section and they show here.", "prices");
      if (variant === "photo") return box(<PricingPhoto c={c} bookHref={(service) => bookHref(site, service)} />, "prices");
      if (variant === "open") return box(<PricingOpen c={c} bookHref={(service) => bookHref(site, service)} />, "prices");
      return box(<Pricing c={c} variant={variant} bookHref={(service) => bookHref(site, service)} card="anx-card" />, "prices");
    }

    case "stats": {
      if (items(c).length === 0) return empty("Numbers", "Add your numbers in this section and they show here.");
      if (variant === "beside") return box(<NumbersBeside c={c} />);
      if (variant === "band") return box(<NumbersBand c={c} />);
      return box(
        <>
          {text(c, "title") && <Heading title={text(c, "title")} intro={text(c, "intro")} />}
          <Stats c={c} variant={variant} />
        </>,
      );
    }

    case "menu": {
      if (items(c).length === 0) return empty(text(c, "title", "The menu"), "Add your dishes in this section and they show here.", "menu");
      if (variant === "thumbs") return box(<MenuThumbs c={c} orderHref={(dish) => bookHref(site, dish)} />, "menu");
      if (variant === "tabs") return box(<MenuByGroup c={c} orderHref={(dish) => bookHref(site, dish)} />, "menu");
      return box(<Menu c={c} variant={variant} card="anx-card" orderHref={(dish) => bookHref(site, dish)} />, "menu");
    }

    case "events": {
      const rows = items<{ name?: string; day?: string; month?: string; time?: string; place?: string; text?: string; photo?: string; photosUrl?: string }>(c);
      const title = text(c, "title", "Upcoming events");
      if (rows.length === 0) return empty(title, "Add your events in this section and they show here.", "events");
      return box(
        <>
          <Heading title={title} intro={text(c, "intro")} />
          <div className="grid gap-3 md:gap-5" style={grid(300)}>
            {rows.map((e, i) => (
              <article key={i} className="anx-card an-rv flex flex-col overflow-hidden">
                {safeUrl(e.photo) && <Photo src={e.photo} label={e.name ?? "event"} className="aspect-[16/10] w-full" />}
                <div className="flex gap-4 p-5">
                  {(e.day || e.month) && (
                    <div className="anx-date">
                      <strong className="text-[24px] leading-none">{e.day}</strong>
                      <span className="text-[11px] font-bold uppercase tracking-[.1em]">{e.month}</span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="an-big m-0 text-[20px] leading-tight">{e.name}</h3>
                    {(e.time || e.place) && <p className="mb-0 mt-1.5 text-[14px]" style={muted}>{[e.time, e.place].filter(Boolean).join(" · ")}</p>}
                    {e.text && <p className="mb-0 mt-2 text-[15px] leading-[1.55]" style={muted}>{e.text}</p>}
                    {safeUrl(e.photosUrl) && <a href={safeUrl(e.photosUrl) ?? undefined} className="mt-2 inline-block text-[14px] font-bold underline underline-offset-4">See photos</a>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>,
        "events",
      );
    }

    case "give": {
      if (variant !== "default") return box(<Give c={c} variant={variant} site={site} contact={contactHref(site)} />, "give");
      const ways = items<{ title?: string; text?: string; bank?: string; number?: string; holder?: string }>(c).map((w) => ({ ...w, text: w.number ? [w.number, w.bank, w.holder].filter(Boolean).join(" · ") : w.text }));
      return box(
        <div className="anx-card an-rv px-6 py-9 md:px-11 md:py-12">
          <div className="flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
            <div className="max-w-[640px]">
              <h2 className="an-big m-0 text-[clamp(28px,4vw,40px)] leading-[1.06]">{text(c, "title", "Support what we do")}</h2>
              {text(c, "text") && <p className="mb-0 mt-3 text-[16px] leading-[1.6] md:text-[17px]" style={muted}>{text(c, "text")}</p>}
            </div>
            <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Give now" fallbackHref={safeUrl(c.giveLink) ?? contactHref(site)} className="anx-btn min-h-[52px] shrink-0 px-8 text-[16px] font-bold" filled={accentBg} />
          </div>
          {ways.length > 0 && (
            <div className="mt-7 grid gap-3" style={grid(220)}>
              {ways.map((w, i) => (
                <div key={i} className="anx-inner p-5">
                  <strong className="text-[17px]">{w.title}</strong>
                  {w.text && <p className="mb-0 mt-1 whitespace-pre-line text-[14px] leading-[1.55]" style={muted}>{w.text}</p>}
                </div>
              ))}
            </div>
          )}
        </div>,
        "give",
      );
    }

    case "map":
      if (!site.contact.address?.trim()) return empty(text(c, "title", "Find us"), "Add your address in your website settings and the map shows here.", "map");
      if (variant !== "default") return box(<FindUs c={c} variant={variant} site={site} />, "map");
      return box(
        <>
          {text(c, "title") && <Heading title={text(c, "title")} intro={text(c, "intro") || site.contact.address} />}
          <MapBox address={site.contact.address} className="anx-round" height="clamp(260px, 42vw, 460px)" />
        </>,
        "map",
      );

    case "booking": {
      if (variant !== "default") return box(<Booking c={c} variant={variant} site={site} />, "book");
      const services = text(c, "services").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30);
      return box(
        <div className="an-rv grid gap-6 md:grid-cols-[5fr_7fr] md:gap-12">
          <div className="flex flex-col gap-3">
            <h2 className="an-big m-0 text-[clamp(30px,5vw,50px)] leading-[1.04]">{text(c, "title", "Book or ask us anything")}</h2>
            <p className="m-0 text-[16px] leading-[1.6] md:text-[18px]" style={muted}>{text(c, "intro", "Fill this in and we will call you soon.")}</p>
          </div>
          <div className="anx-card p-5 md:p-7">
            <BookingForm site={site.name} enabled={!site.basePath} services={services} buttonLabel={text(c, "buttonLabel", "Send")} thanks={text(c, "thanks", "Thank you! We will call you soon.")} />
          </div>
        </div>,
        "book",
      );
    }

    case "products": {
      const { list: all, all: isAll } = productsFor(site, c, section.id);
      const limit = Math.max(1, Math.min(Number(c.count) || 12, 24));
      return box(
        <>
          <Heading title={text(c, "title", "Shop")} intro={text(c, "intro")} />
          {all.length === 0 ? (
            <p className="m-0 text-[15px]" style={muted}>Products will show here.</p>
          ) : (
            <>
              {variant === "feature" ? (
                <FeatureProducts site={site} products={all} urlFilters={isAll} total={isAll && !hasSeeAll(c) ? site.productTotal : undefined} />
              ) : (
                <ProductGrid site={site} products={all} limit={limit} urlFilters={isAll} total={isAll && !hasSeeAll(c) ? site.productTotal : undefined} />
              )}
              <SeeAll site={site} c={c} />
            </>
          )}
        </>,
        "shop",
      );
    }

    case "categories":
      if (!items<{ name?: string }>(c).some((t) => t.name)) return empty(text(c, "title", "Shop by category"), "Add your categories in this section and they show here.");
      return box(variant === "rows" ? <CategoryRows c={c} site={site} /> : <Categories c={c} site={site} variant={variant} />);

    case "promos":
      if (items(c).length === 0) return empty("Promo banners", "Add a banner in this section and it shows here.");
      return box(variant === "stack" ? <PromoStack c={c} site={site} /> : <Promos c={c} site={site} variant={variant} />);

    case "sale": {
      const chosen = site.sectionProducts?.[String(section.id)] ?? productsFor(site, c, section.id).list;
      if (chosen.length === 0) return empty(text(c, "title", "Flash sale"), "Pick the product on sale in this section. Add products to your website first if you have none.");
      return box(<FlashSale c={c} site={site} variant={variant} id={section.id} />);
    }

    case "logos":
      if (items(c).length === 0) return empty("Brands", "Add brands or partners in this section and they show here.");
      return box(<Brands c={c} look={variant} />);

    case "social":
      if (site.social.length === 0) return empty(text(c, "title", "Follow us"), "Add your social links in your website settings and they show here.", "follow");
      return box(
        <div className="an-rv flex flex-col items-center gap-4 text-center">
          <h2 className="an-big m-0 text-[clamp(28px,4vw,40px)] leading-[1.06]">{text(c, "title", "Follow us")}</h2>
          {text(c, "intro") && <p className="m-0 max-w-[520px] text-[16px] leading-[1.6]" style={muted}>{text(c, "intro")}</p>}
          <div className="flex flex-wrap justify-center gap-2.5">
            {site.social.map((s) => (
              <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" className="anx-btn anx-line flex min-h-12 items-center px-6 text-[15px] font-bold capitalize no-underline">
                {s.platform}
              </a>
            ))}
          </div>
        </div>,
        "follow",
      );

    case "signup":
      return box(
        <div className="anx-card an-rv flex flex-col items-center gap-3 px-6 py-10 text-center md:px-10 md:py-14">
          <h2 className="an-big m-0 text-[clamp(28px,4vw,40px)] leading-[1.06]">{text(c, "title", "Stay in the loop")}</h2>
          {text(c, "intro") && <p className="m-0 mb-2 max-w-[520px] text-[16px] leading-[1.6]" style={muted}>{text(c, "intro")}</p>}
          <SignupForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Sign up")} thanks={text(c, "thanks", "Thank you. You are on the list.")} note={text(c, "note")} />
        </div>,
        "signup",
      );

    case "sermons": {
      const list = items<{ title?: string; speaker?: string; date?: string; length?: string; text?: string; photo?: string; videoUrl?: string; audioUrl?: string }>(c);
      const title = text(c, "title", "Messages");
      if (list.length === 0) return empty(title, "Add your messages in this section and they show here.", "watch");
      return box(
        <>
          <Heading title={title} intro={text(c, "intro")} />
          <div className="grid gap-3 md:gap-5" style={grid(280)}>
            {list.map((m, i) => (
              <article key={i} className="anx-card an-rv flex flex-col overflow-hidden">
                <div className="relative">
                  <Photo src={safeUrl(m.photo) ?? youtubeThumb(m.videoUrl) ?? ""} label={m.title ?? "message"} className="aspect-video w-full" />
                  {safeUrl(m.videoUrl) && (
                    <PlayVideo url={m.videoUrl} title={`Play ${m.title ?? "video"}`} className="anx-play">▶</PlayVideo>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-5">
                  <h3 className="an-big m-0 text-[20px] leading-tight">{m.title}</h3>
                  <p className="m-0 text-[13px]" style={muted}>{[m.speaker, m.date, m.length].filter(Boolean).join(" · ")}</p>
                  {m.text && <p className="m-0 mt-1 text-[14px] leading-[1.55]" style={muted}>{m.text}</p>}
                  {safeUrl(m.audioUrl) && <audio controls preload="none" src={safeUrl(m.audioUrl) ?? undefined} className="mt-auto w-full pt-2" />}
                </div>
              </article>
            ))}
          </div>
        </>,
        "watch",
      );
    }

    case "ministries": {
      const groups = items<{ name?: string; text?: string; photo?: string }>(c);
      const title = text(c, "title", "Our groups");
      if (groups.length === 0) return empty(title, "Add your groups in this section and they show here.", "groups");
      return box(
        <>
          <Heading title={title} intro={text(c, "intro")} />
          <div className="grid gap-3 md:gap-5" style={grid(260)}>
            {groups.map((g, i) => (
              <article key={i} className="anx-card an-rv overflow-hidden">
                {safeUrl(g.photo) && <Photo src={g.photo} label={g.name ?? "group"} className="aspect-[16/10] w-full" />}
                <div className="p-5">
                  <h3 className="an-big m-0 text-[20px] leading-tight">{g.name}</h3>
                  {g.text && <p className="mb-0 mt-1.5 whitespace-pre-line text-[15px] leading-[1.55]" style={muted}>{g.text}</p>}
                </div>
              </article>
            ))}
          </div>
        </>,
        "groups",
      );
    }

    case "books": {
      const list = items<{ title?: string; series?: string; text?: string; photo?: string; price?: string; pages?: string; readUrl?: string; pdfUrl?: string; buyUrl?: string }>(c);
      const title = text(c, "title", "Books");
      if (list.length === 0) return empty(title, "Add your books in this section and they show here.", "books");
      return box(
        <>
          <Heading title={title} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 md:gap-x-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(46%, 210px), 1fr))" }}>
            {list.map((b, i) => {
              const price = (b.price ?? "").trim();
              const free = price === "" || price === "0" || price.toLowerCase() === "free";
              const get = free ? safeUrl(b.pdfUrl) : safeUrl(b.buyUrl);
              const read = safeUrl(b.readUrl);
              return (
                <article key={i} className="an-rv flex flex-col gap-2">
                  {safeUrl(b.photo) ? (
                    <Photo src={b.photo} label={b.title ?? "book"} className="anx-round aspect-[2/3] w-full" />
                  ) : (
                    <div className="anx-card flex aspect-[2/3] w-full flex-col justify-end p-4">
                      {b.series && <span className="text-[11px] font-bold uppercase tracking-[.12em]" style={act}>{b.series}</span>}
                      <span className="an-big text-[20px] leading-tight">{b.title}</span>
                    </div>
                  )}
                  <h3 className="an-big m-0 mt-1 text-[18px] leading-tight">{b.title}</h3>
                  {b.text && <p className="m-0 line-clamp-3 text-[14px] leading-[1.5]" style={muted}>{b.text}</p>}
                  <span className="text-[14px] font-bold" style={act}>{free ? "Free" : price}</span>
                  <div className="mt-auto flex flex-wrap gap-2">
                    {get && <a href={get} target="_blank" rel="noopener noreferrer" className="anx-btn flex min-h-10 items-center px-4 text-[13px] font-bold no-underline" style={accentBg}>{free ? "Download PDF" : "Buy"}</a>}
                    {read && <a href={read} target="_blank" rel="noopener noreferrer" className="anx-btn anx-line flex min-h-10 items-center px-4 text-[13px] font-bold no-underline">{free ? "Read online" : "Read a sample"}</a>}
                  </div>
                </article>
              );
            })}
          </div>
        </>,
        "books",
      );
    }

    case "albums":
      return <Albums site={site} c={c} box={box} empty={empty} />;

    case "text":
      if (variant !== "columns") return null;
      if (!text(c, "text").trim()) return empty("Words", "Write something in this section and it shows here.");
      return box(<TextColumns c={c} />);

    default:
      // A borrowed look with nothing in it yet.
      return borrows(site.templateKey, section.type, variant) ? empty(text(c, "title", "Nothing here yet"), "Add your words for this section in the builder.") : null;
  }
}

const SAMPLE_ALBUMS: SiteAlbum[] = [
  { title: "Opening day", token: "", eventDate: null, count: 24, cover: null, locked: false, url: "#", photos: [] },
  { title: "Behind the scenes", token: "", eventDate: null, count: 58, cover: null, locked: false, url: "#", photos: [] },
  { title: "End of year", token: "", eventDate: null, count: 31, cover: null, locked: false, url: "#", photos: [] },
];

/** The albums the owner switched on for this website. */
async function Albums({ site, c, box, empty }: { site: PublishedSite; c: Content; box: Wrap; empty: (title: string, words: string, id?: string) => ReactNode }) {
  const title = text(c, "title", "Photos");
  const albums = site.name === "preview" ? SAMPLE_ALBUMS : await getSiteAlbums(site.name);
  if (albums.length === 0) return empty(title, "Your photo albums will show here. In the editor, open this section and switch an album on.", "photos");

  return box(
    <>
      <Heading title={title} intro={text(c, "intro")} />
      <div className="grid gap-3 md:gap-5" style={grid(250)}>
        {albums.map((a, i) => (
          <a key={i} href={linkFor(site, a.url)} className="anx-card an-rv overflow-hidden no-underline">
            <Photo src={a.cover} label={a.title} className="aspect-[4/3] w-full" />
            <div className="p-4">
              <h3 className="an-big m-0 text-[19px] leading-tight">{a.title}</h3>
              <span className="text-[13px]" style={muted}>{a.locked ? "Locked, needs a PIN" : `${a.count} ${a.count === 1 ? "photo" : "photos"}`}</span>
            </div>
          </a>
        ))}
      </div>
    </>,
    "photos",
  );
}
