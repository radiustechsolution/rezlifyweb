"use client";

import type { PortfolioProject } from "@/lib/portfolio";
import type { ShopPage } from "@/lib/server/shops";
import type { SiteContent, SitePublic, SiteSection } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { BizHome } from "./BizHome";
import { SvcApp } from "@/components/svc/SvcApp";
import { isTemplate, type SvcTemplate } from "@/components/svc/templates";
import type { SvcView } from "@/components/svc/pages";
import { Footer, Header, MobileBar } from "./BizFrame";
import { fontsHref, inkOn, quickLink, styleClass, styleOf, styleVars } from "@/lib/site-style";
import { baseLook, Biz, btn, cardClass, Icon, Img, lookStyle, nameFor, newTab, radius, serif, type BizCtx, type Variant, useBiz } from "./kit";

/**
 * A business website (type "business"): artisans and services, in one of three looks
 * (Professional, Bold, Friendly). Portfolios (type "portfolio") use the same parts, work first,
 * in their own looks (Studio, Showcase, Editorial). Booking and paying happen on Rezlify, so the money is held
 * safely until the job is done.
 *
 * Layout follows the page's own width (container queries), so the builder's preview box shows
 * exactly what a phone or computer would.
 */

type Props = {
  content: SiteContent;
  site: Pick<SitePublic, "shop"> & { name?: string | null };
  page: ShopPage | null;
  rezlify: string;
  homeHref?: string;
  /** A project's page on this site, with {id} in place of the project. */
  workHref?: string | null;
  /** Show one project instead of the home page. */
  work?: { project: PortfolioProject; homeHref: string } | null;
  /** Templates: the website's own pages, with {page} in place of e.g. "services/cleaning". */
  pageHref?: string | null;
  /** Templates: show one of the website's own pages instead of the home page. */
  svcView?: SvcView | null;
  compact?: boolean;
  framed?: boolean;
};

const KEYFRAMES = `
@keyframes bz-in { from { opacity: 0; transform: translateX(24px) } to { opacity: 1; transform: none } }
@keyframes bz-marquee { from { transform: translateX(0) } to { transform: translateX(-33.333%) } }
.sp-in { animation: bz-in .35s cubic-bezier(.2,.7,.2,1) both }
@media (prefers-reduced-motion: reduce) { .sp-in { animation: none !important } }
`;

/** Which sections have something to show. */
function hasContent(k: SiteSection, c: SiteContent, page: ShopPage | null): boolean {
  const s = page?.shop;
  switch (k) {
    case "about":
      return Boolean(c.about?.trim());
    case "highlights":
      return c.highlights.length > 0;
    case "services":
      return Boolean(s?.artisan && (s.artisan.trade || s.artisan.extraTrades.length));
    case "offerings":
      return c.offerings.length > 0;
    case "packages":
      return (s?.packages?.length ?? 0) > 0;
    case "portfolio":
      return (s?.portfolio?.length ?? 0) > 0;
    case "gallery":
      return (c.galleryPhotos?.length ?? 0) > 0;
    case "products":
      return (page?.listings.length ?? 0) > 0;
    case "lawyer":
      return Boolean(s?.lawyer);
    case "testimonials":
      return c.testimonials.length > 0;
    case "reviews":
      return (s?.serviceReviews?.summary.count ?? s?.owner.ratingCount ?? 0) > 0;
    case "faq":
      return c.faq.length > 0;
    case "cta":
      return Boolean(c.cta?.title);
    case "contact":
      return true;
    // The section library: only templates draw these.
    case "steps":
      return Boolean(c.template && c.steps?.length);
    case "areas":
      return Boolean(c.template && (c.areas?.length || c.contact.hours));
    case "request":
      return Boolean(c.template);
    default:
      return false;
  }
}

export function BizApp({ content: c, site, page, rezlify, homeHref = "/", workHref = null, work = null, pageHref = null, svcView = null, compact = false, framed = false }: Props) {
  const kind = c.type === "portfolio" ? "portfolio" : "business";
  const variant: Variant = kind === "portfolio" ? (c.portfolio?.look ?? "studio") : (c.business?.look ?? "professional");
  const look = baseLook(variant);
  const accent = c.theme.accent ?? "#0B6B45";
  const shop = page?.shop ?? null;
  const shopName = shop?.name ?? site.shop.name;
  const shopUrl = `${rezlify}/shops/${site.shop.slug}`;
  const offersServices = Boolean(shop?.artisan);
  const summary = shop?.serviceReviews?.summary;
  const rating = summary?.count ? { average: summary.average, count: summary.count } : shop?.owner.ratingCount ? { average: shop.owner.ratingAvg, count: shop.owner.ratingCount } : null;
  const home = work ? work.homeHref : homeHref;
  const templated = isTemplate(c.template) && kind === "business";
  // A project shown by a template is one of its own pages.
  const view: SvcView | null = templated ? (svcView ?? (work ? { kind: "project", project: work.project } : null)) : null;
  const offHome = Boolean(work || view);
  const style = styleOf(c.theme);
  const fonts = fontsHref(style.font);
  const q = quickLink(c.quickAction ?? (c.contact.whatsapp ? { on: true, action: "whatsapp", label: null, color: null, value: null } : null), c.contact);

  const ctx: BizCtx = {
    look,
    variant,
    kind,
    c,
    site,
    page,
    shop,
    name: nameFor(c, shopName),
    accent,
    rezlify,
    shopUrl,
    // Portfolios: "Start a project" (book on Rezlify or chat); businesses: "Book now".
    book: offersServices
      ? { href: `${shopUrl}/book`, label: kind === "portfolio" ? "Start a project" : "Book now", icon: "calendar" }
      : c.contact.whatsapp
        ? { href: `https://wa.me/234${c.contact.whatsapp.replace(/^0/, "")}`, label: kind === "portfolio" ? "Let's talk" : "Chat with us", icon: "whatsapp" }
        : { href: shopUrl, label: "See us on Rezlify", icon: "bag" },
    whatsapp: c.contact.whatsapp,
    quick: q ? { ...q, ink: inkOn(q.color) } : null,
    place: [shop?.city, shop?.state].filter(Boolean).join(", ") || site.shop.place,
    offersServices,
    rating,
    on: c.sections.filter((s) => s.on && hasContent(s.key, c, page)).map((s) => s.key),
    framed,
    compact,
    homeHref: home,
    workHref,
    // The live website gives real addresses; the builder gives "#rz-page:…" links it opens in its preview.
    pageHref: templated && pageHref ? (path) => pageHref.replace("{page}", path) : null,
    anchor: (key) => (offHome ? `${home.split("#")[0]}#${key}` : `#${key}`),
  };

  // A template from the section library draws the whole website its own way, every page of it.
  if (templated) {
    return <SvcApp ctx={ctx} template={c.template as SvcTemplate} keyframes={KEYFRAMES} view={view} />;
  }

  return (
    <Biz.Provider value={ctx}>
      <div
        style={{ ...lookStyle(variant, accent), ...styleVars(style) }}
        className={cn("@container relative min-h-full overflow-x-clip bg-[var(--bz-bg)] font-sans text-[var(--bz-ink)] antialiased", look === "bold" && "[color-scheme:dark]", styleClass(style))}
      >
        {/* The owner's font pair, when they picked one (React puts the link in the page's head). */}
        {fonts ? <link rel="stylesheet" href={fonts} precedence="default" /> : null}
        <style>{KEYFRAMES}</style>
        <Header />
        {work ? <WorkView project={work.project} /> : <BizHome />}
        <Footer />
        <MobileBar />
      </div>
    </Biz.Provider>
  );
}

function monthLabel(ym: string | null): string | null {
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return null;
  return new Date(y, m - 1, 1).toLocaleDateString("en-NG", { month: "long", year: "numeric" });
}

/** One project: every photo, the story, and more work. */
function WorkView({ project: p }: { project: PortfolioProject }) {
  const { look, shop, book, anchor, workHref, framed } = useBiz();
  const meta = [p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ");
  const [first, ...rest] = p.photos;
  const others = (shop?.portfolio ?? []).filter((o) => o.id !== p.id);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 @3xl:px-8 @3xl:py-14">
      <a href={anchor("portfolio")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--bz-muted)] hover:text-[var(--bz-ink)]">
        <Icon name="left" className="h-4 w-4" />
        All work
      </a>
      {meta ? <p className={cn("mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-text)]", look === "bold" && "font-mono")}>{meta}</p> : null}
      <h1 className={cn("mt-3 max-w-4xl break-words text-[var(--bz-ink)]", look === "bold" ? "text-5xl font-black uppercase leading-[0.9] tracking-tight @3xl:text-7xl" : look === "friendly" ? cn(serif, "text-5xl @3xl:text-6xl") : "text-4xl font-bold tracking-tight @3xl:text-6xl")}>{p.title}</h1>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {p.verified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_12%,transparent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-text)]">
            <Icon name="shield" className="h-3.5 w-3.5" />
            Done for a customer through Rezlify
          </span>
        ) : null}
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--bz-muted)] underline-offset-4 hover:underline">
            {p.linkHost ?? "See it live"}
            <Icon name="arrow" className="h-4 w-4" />
          </a>
        ) : null}
      </div>

      {first ? <Img src={first.url} alt={p.title} className={cn("mt-10 aspect-[4/3] w-full object-cover @3xl:aspect-[16/9]", radius(look, "lg"))} /> : null}

      <div className="mt-10 grid grid-cols-1 gap-10 @5xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {p.description ? <p className="whitespace-pre-line break-words text-lg leading-relaxed text-[var(--bz-muted)]">{p.description}</p> : null}
          {rest.length ? (
            <div className="mt-10 columns-1 gap-4 @2xl:columns-2">
              {rest.map((ph) => (
                <Img key={ph.id} src={ph.url} alt={p.title} className={cn("mb-4 w-full break-inside-avoid object-cover", radius(look))} />
              ))}
            </div>
          ) : null}
        </div>
        <aside className="min-w-0">
          <div className={cn(cardClass(look), "sticky top-24 p-6")}>
            <p className="font-bold text-[var(--bz-ink)]">Want something like this?</p>
            <p className="mt-1 text-sm text-[var(--bz-muted)]">Tell us what you need. You pay through Rezlify, and the money is only released when you&apos;re happy.</p>
            <a href={book.href} {...newTab} className={cn(btn(look, "solid"), "mt-5 w-full")}>
              <Icon name={book.icon} className="h-4 w-4" />
              {book.label}
            </a>
          </div>
        </aside>
      </div>

      {others.length && workHref ? (
        <div className="mt-16">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--bz-muted)]">More work</p>
          <div className="mt-4 grid grid-cols-2 gap-4 @3xl:grid-cols-3">
            {others.slice(0, 3).map((o) => (
              <a key={o.id} href={workHref.replace("{id}", String(o.id))} {...(framed ? newTab : {})} className="group block">
                <span className={cn("block overflow-hidden", radius(look))}>
                  <Img src={o.photos[0]?.url} alt={o.title} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                </span>
                <span className="mt-2 block truncate text-sm font-semibold text-[var(--bz-ink)]">{o.title}</span>
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </main>
  );
}
