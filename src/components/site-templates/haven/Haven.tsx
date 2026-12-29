import Link from "next/link";
import type { ReactNode } from "react";
import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "../shared/gr.css";
import "../lens/lens.css";
import "../shared/openings.css";
import "./haven.css";
import { headerContent, isOn, items, pageHref, safeUrl, slugHref, text, productsFor } from "../anchor/helpers";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { navLook } from "../hearth/navLook";
import { MobileMenu, type MobileStyle } from "../hearth/MobileMenu";
import type { NavSub } from "../hearth/navItems";
import { LensMode } from "../lens/LensMode";
import { lensFont } from "../lens/fonts";
import { lensModeOf } from "../lens/theme";
import { anySection, isNewLook } from "../shared/AnySection";
import { SectionBand, ContactBand } from "../shared/band";
import { Cta, Faq, Gallery, Reviews, Steps, Team } from "../shared/blocks";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { ContactStyles, isContactStyle } from "../shared/Contact";
import { footerOf } from "../shared/footer";
import { ext, navFor } from "../shared/navFor";
import { ProductGrid } from "../shared/ProductGrid";
import { SignupSection } from "../shared/SignupSection";
import { SiteMark } from "../shared/SiteMark";
import { havenVars } from "./theme";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const pad = "pt-[64px] md:pt-[110px]";

/** Haven: a website for house agents. Draws one page of a published site. */
export function Haven({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const home = site.pages.find((p) => p.key === "home")?.sections.find((s) => s.type === "hero")?.content ?? {};
  const font = lensFont(home.font);

  return (
    <div className={cn("an-root ln-root hv-root", font.className, still && "an-still ln-still")} style={{ ...havenVars(site), ...font.style, background: "var(--an-bg)", color: "var(--an-tx)" } as React.CSSProperties}>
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

function House({ size = 24 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11 12 3.5 21 11M5.5 9.5V20h13V9.5M10 20v-6h4v6" />
    </svg>
  );
}

const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu));
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const call = site.contact.phone ? tel(site.contact.phone) : pageHref(site, "about", "#contact");
  const link = (p: NavSub, extra: string) => (
    <a key={p.key} href={p.href} {...ext(p)} className={`ln-ui flex items-center whitespace-nowrap rounded-full no-underline ${extra}`} style={p.current ? { background: "var(--an-card2)", color: "var(--an-tx)" } : muted} aria-current={p.current ? "page" : undefined}>
      {p.label}
    </a>
  );
  const cls = "hr-btn ln-ui min-h-11 gap-2 whitespace-nowrap rounded-full px-5 text-sm font-bold md:px-6";
  const filled = { background: "var(--an-tx)", color: "var(--an-bg)" };
  const buttons = nav.buttons ? (
    nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Call us" fallbackHref={call} className={cls} filled={filled} />)
  ) : (
    <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Call us" fallbackHref={call} arrow={false} className={cls} filled={filled} />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-pillbar", look.className)} {...look.attrs} style={look.style}>
      <header className="nv-pill flex items-center justify-between gap-3 border-b py-3.5 md:py-4" style={lineBorder}>
        <Link href={slugHref(site, "")} className="ln-ui flex items-center gap-2.5 text-[20px] font-extrabold leading-none text-inherit no-underline md:shrink-0 md:text-[22px]">
          <SiteMark site={site}>
            <House />
          </SiteMark>
        </Link>
        <nav aria-label="Pages" className="ln-nav hidden min-w-0 flex-1 gap-1 overflow-x-auto text-[15px] font-medium md:flex [&>a:first-child]:ml-auto [&>a:last-child]:mr-auto">
          {nav.links.map((p) => link(p, "min-h-10 px-4"))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <BasketButton />
          <LensMode site={site.name ?? "site"} start={lensModeOf(site)} light={havenVars(site, "light")} dark={havenVars(site, "dark")} />
          <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
          <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
        </div>
      </header>
      <nav aria-label="Pages" className={`ln-nav -mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3 text-sm font-medium md:hidden${mm !== "strip" ? " max-md:hidden" : ""}`}>
        {nav.links.map((p) => link(p, "min-h-10 px-3.5"))}
      </nav>
    </div>
  );
}

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const variant = section.variant;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-6" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  if (section.type === "rsvp" || section.type === "form") return <SignupSection section={section} site={site} />;
  // Haven's own sections, and looks made for every design or borrowed from another, are drawn by the shared pieces.
  if (isNewLook(section, site.templateKey)) return anySection(section, site, wrap);

  switch (section.type) {
    case "gallery": {
      const own = Array.isArray(c.photos) && c.photos.length > 0 ? c.photos : items<{ photo?: string }>(c).map((r) => r.photo).filter((p) => safeUrl(p));
      return wrap(<div className="anx"><Gallery c={{ ...c, photos: own }} variant={variant} card="rounded-[14px]" label="your homes" fallback="Photos" /></div>, "photos");
    }
    case "reviews":
      return wrap(<div className="anx"><Reviews c={c} variant={variant} fallback="What clients say" /></div>, "reviews");
    case "faq":
      return wrap(<div className="anx"><Faq c={c} variant={variant} fallback="Good to know" /></div>);
    case "steps":
      return wrap(<div className="anx"><Steps c={c} variant={variant} badge="rounded-full" fallback="How it works" /></div>);
    case "team":
      return wrap(<div className="anx"><Team c={c} variant={variant} card="rounded-[14px]" /></div>);
    case "cta":
      return wrap(<div className="anx"><Cta site={site} c={c} variant={variant} href={pageHref(site, "book", "#viewing")} fallbackTitle="Looking for a house?" fallbackLabel="Book a viewing" /></div>);
    case "contact":
      return wrap(<ContactBand c={c}><ContactStyles c={c} site={site} variant={isContactStyle(variant) ? variant : "find"} /></ContactBand>, "contact");
    case "products": {
      const { list, all } = productsFor(site, c, section.id);
      const limit = Math.max(1, Math.min(Number(c.count) || 12, 24));
      return wrap(
        <div className="anx">
          <h2 className="an-big m-0 mb-7 text-[clamp(30px,4.6vw,52px)]">{text(c, "title", "Shop")}</h2>
          {list.length === 0 ? <p className="m-0 text-[15px]" style={muted}>Products will show here.</p> : <><ProductGrid site={site} products={list} limit={limit} urlFilters={all} total={all && !hasSeeAll(c) ? site.productTotal : undefined} /><SeeAll site={site} c={c} /></>}
        </div>,
        "shop",
      );
    }
    case "booking":
      return anySection({ ...section, variant: variant === "default" ? "centred" : variant }, site, wrap);
    case "about":
      return anySection({ ...section, variant: variant === "default" ? "agent" : variant }, site, wrap);
    default:
      return anySection(section, site, wrap);
  }
}

/** A street of houses in one line, drawn under the To Let board. */
function Street() {
  return (
    <svg className="hv-street" viewBox="0 0 840 90" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M0 88h840M40 88V44l46-32 46 32v44M76 88V62h22v26M168 88V26h106v62M180 40h26v18h-26zM238 40h26v18h-26zM210 88V66h22v22M312 88V30l58-24 58 24v58M356 88V54h26v34M462 88V40h102v48M462 40l51-30 51 30M502 88V62h22v26M600 88V18h92v70M612 30h26v18h-26zM654 30h26v18h-26zM612 60h26v18h-26zM654 60h26v18h-26zM724 88V46l46-32 46 32v42M760 88V64h22v24" />
    </svg>
  );
}

function Footer({ site }: { site: PublishedSite }) {
  const ft = footerOf(site);
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email, address, hours } = site.contact;
  const landlords = pageHref(site, "landlords", pageHref(site, "about", "#contact"));
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <footer className="an-bleed ln-ui mt-[72px] border-t md:mt-[110px]" style={{ ...lineBorder, ...ft.style }}>
      <div className="an-wrap pt-14 md:pt-20">
        <a href={phone ? tel(phone) : landlords} className="hv-board">
          <strong className="an-big">TO LET?</strong>
          <span>{phone ? `Call ${phone}` : "List your house with us"}</span>
        </a>
        <i className="hv-post" aria-hidden="true" />
        <Street />
        {ft.showTagline && ft.tagline && <p className="m-0 mt-8 text-center text-[17px] font-semibold">{ft.tagline}</p>}
        <div className="flex flex-col gap-6 py-8 text-sm md:flex-row md:items-start md:justify-between">
          {ft.showContact && (
            <div className="flex flex-col gap-1">
              <strong>{site.title}</strong>
              {address && <span style={muted}>{address}</span>}
              {hours && <span style={muted}>{hours}</span>}
              {email && <a href={`mailto:${email}`} className="break-all no-underline" style={muted}>{email}</a>}
            </div>
          )}
          {ft.showMenu && (
            <nav aria-label="Pages at the bottom" className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
              {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="text-inherit no-underline">{p.title}</a>)}
              {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="text-inherit no-underline">Check an order</a>}
            </nav>
          )}
          {ft.showSocial && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
              {site.social.map((s) => <a key={s.platform} href={s.url} className="text-inherit no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t py-6 text-[13px]" style={{ ...lineBorder, ...muted }}>
          <span>{ft.customCopyright ?? `© ${new Date().getFullYear()} ${site.title}`}</span>
          <span className="flex flex-wrap gap-4">
            {ft.links.map((l) => <a key={`${l.label}${l.url}`} href={l.url} target="_blank" rel="noopener noreferrer" className="text-inherit no-underline">{l.label}</a>)}
            {ft.credit && <a href={ft.credit.url} className="text-inherit no-underline">{ft.credit.text}</a>}
            <a href="#top" className="text-inherit no-underline">Back to top</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
