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
import "./lens.css";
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
import { LensGallery, type Frame } from "./LensGallery";
import { LensHero } from "./LensHero";
import { LensList, LensStatement } from "./LensParts";
import { lensVars } from "./theme";

const serif = localFont({
  src: [
    { path: "../../../app/fonts/dm-serif-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../app/fonts/dm-serif-display-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-dmserif",
  display: "swap",
});

const archivo = localFont({
  src: "../../../app/fonts/Archivo-latin-wdth-variable.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  display: "swap",
});

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;
const pad = "pt-[72px] md:pt-[120px]";

/** Lens: a simple, editorial website for photographers. Draws one page of a published site. */
export function Lens({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));
  const noMarquee = page.sections.some((s) => !isOn(s, "marquee"));

  return (
    <div className={cn("an-root ln-root", serif.variable, archivo.variable, still && "an-still ln-still", noMarquee && "ln-nomarquee")} style={lensVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <div className="an-wrap flex flex-col">
          <Header site={site} page={page} />
          {lookup ? (
            <OrderLookup site={site.name} enabled={!site.basePath} />
          ) : product ? (
            <ProductPage site={site} product={product} />
          ) : (
            page.sections.map((section, i) => <Section key={section.id} section={section} site={site} first={i === 0} />)
          )}
        </div>
        <Footer site={site} />
      </BasketProvider>
    </div>
  );
}

/* --------------------------------- pieces --------------------------------- */

/** The last word of a heading in the italic serif. */
function Em({ title }: { title: string }) {
  const all = title.trim().split(/\s+/);
  if (all.length < 2) return <span className="ln-it">{title}</span>;
  const tail = all.pop();
  return (
    <>
      {all.join(" ")} <span className="ln-it">{tail}</span>
    </>
  );
}

function Aperture({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9.5" />
      <path d="m14.3 2.9-4.6 8M20.4 8.9h-9.2M19.3 17l-4.6-8M9.7 21.1l4.6-8M3.6 15.1h9.2M4.7 7l4.6 8" />
    </svg>
  );
}

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const nav = navFor(site, page, site.pages.filter((p) => p.showInMenu));
  const menu = nav.links;
  const mm: MobileStyle = site.nav?.mobile ?? "strip";
  const book = pageHref(site, "book", "#book");
  const link = (p: NavSub, extra: string) => (
    <a key={p.key} href={p.href} {...ext(p)} className={`ln-ui flex items-center whitespace-nowrap rounded-full no-underline ${extra}`} style={p.current ? { background: "rgba(255,255,255,.14)" } : { color: "rgba(255,255,255,.72)" }} aria-current={p.current ? "page" : undefined}>
      {p.label}
    </a>
  );
  const buttons = (
    nav.buttons ? nav.buttons.map((b) => <SiteButton key={b.key} site={site} c={b.c} labelKey="label" fallbackLabel="Book a shoot" fallbackHref={book} className="hr-btn ln-ui ln-pill min-h-11 gap-2 whitespace-nowrap rounded-full bg-white px-5 text-sm font-bold md:min-h-12 md:px-6 md:text-[15px]" />) : <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Book a shoot" fallbackHref={book} className="hr-btn ln-ui ln-pill min-h-11 gap-2 whitespace-nowrap rounded-full bg-white px-5 text-sm font-bold md:min-h-12 md:px-6 md:text-[15px]" />
  );
  const look = navLook(site.nav);
  return (
    <div className={cn("hr-bar nv-d nv-pillbar", look.className)} {...look.attrs} style={look.style}>
      <header className="nv-pill mt-3 flex items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2 text-white md:mt-5 md:py-2.5 md:pl-6 md:pr-2.5" style={{ background: "#0B0C0B" }}>
        <Link href={slugHref(site, "")} className="an-big flex items-center gap-2.5 text-[20px] leading-none text-white no-underline md:text-[22px]">
          <SiteMark site={site}>
            <Aperture />
          </SiteMark>
        </Link>
        <nav aria-label="Pages" className="hidden gap-1 text-[15px] font-medium md:flex">
          {menu.map((p) => link(p, "min-h-10 px-4"))}
        </nav>
        <div className="flex items-center gap-2">
          <BasketButton />
          <span className={mm !== "strip" && mm !== "bottom" ? "contents max-md:hidden" : "contents"}>{buttons}</span>
          <MobileMenu style={mm} links={nav.mobile} buttons={buttons} />
        </div>
      </header>
      <nav aria-label="Pages" className={`ln-nav -mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3 text-sm font-medium md:hidden${mm !== "strip" ? " max-md:hidden" : ""}`}>
        {menu.map((p) => (
          <a key={p.key} href={p.href} {...ext(p)} className="ln-ui flex min-h-10 items-center whitespace-nowrap rounded-full px-3.5 no-underline" style={p.current ? { background: "var(--an-card2)" } : muted} aria-current={p.current ? "page" : undefined}>
            {p.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

function Photo({ src, label, className }: { src?: unknown; label: string; className?: string }) {
  const url = safeUrl(src);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" /> : <span>Photo</span>}
    </div>
  );
}

function Heading({ title, intro, link, cap }: { title: string; intro?: string; link?: { href: string; label: string }; cap?: string }) {
  return (
    <div className="an-rv mb-7 flex flex-col gap-3 md:mb-12 md:flex-row md:items-end md:justify-between md:gap-8">
      <div className="flex flex-col gap-3">
        {cap && <span className="ln-cap" style={muted}>{cap}</span>}
        <h2 className="an-big m-0 max-w-[860px] text-[clamp(40px,6.4vw,88px)] leading-[.95]"><Em title={title} /></h2>
      </div>
      {link ? (
        <a href={link.href} className="ln-ui ln-pill flex min-h-[50px] items-center self-start rounded-full border px-6 font-semibold no-underline md:self-auto" style={{ ...cardStyle }}>{link.label} ↗</a>
      ) : intro ? (
        <p className="ln-ui m-0 max-w-[340px] text-base leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>
      ) : null}
    </div>
  );
}

/** One line per "included" row of a package. */
const lines = (value: string) => value.split(/\r?\n|\s*[•·]\s+/).map((l) => l.trim()).filter(Boolean);

/** A link to the booking page that carries a chosen package along. */
function bookWith(book: string, name: string) {
  const [path, hash] = book.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}package=${encodeURIComponent(name)}${hash ? `#${hash}` : ""}`;
}

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const book = pageHref(site, "book", "#book");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-6" : pad}>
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
        return body ? wrap(<p className="an-rv an-big m-0 max-w-[1000px] text-[30px] leading-[1.1] md:text-[clamp(30px,4.6vw,60px)]">{body}</p>) : null;
      }
      const run = (k: string) => words.map((w, i) => (
        <span key={`${k}${i}`} className="flex items-center gap-6 md:gap-12">
          <span className={i % 2 ? "ln-it" : undefined}>{w}</span>
          <span className="text-[.4em]" style={muted} aria-hidden="true">✦</span>
        </span>
      ));
      return (
        <div aria-hidden="true" className="an-mq-clip an-bleed mt-6 overflow-hidden border-y py-4 md:mt-8 md:py-6" style={lineBorder}>
          <div className="an-mq ln-strip an-big flex w-max gap-6 whitespace-nowrap text-[40px] md:gap-12 md:text-[84px]" style={{ animationDuration: "45s" }}>
            {run("a")}{run("b")}
          </div>
        </div>
      );
    }

    case "gallery": {
      const rows = items<{ title?: string; category?: string; place?: string; photo?: string }>(c);
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const frames: Frame[] =
        rows.length > 0
          ? rows.map((r) => ({ title: String(r.title ?? ""), category: String(r.category ?? r.place ?? ""), src: safeUrl(r.photo) ?? "" }))
          : photos.map((p) => ({ title: "", category: "", src: safeUrl(p) ?? "" }));
      const empty = [0, 1, 2, 3].map((i) => <div key={i} className="an-ph" role="img" aria-label="Photo placeholder"><span>Photo</span></div>);
      return wrap(
        <>
          <Heading cap={text(c, "eyebrow")} title={text(c, "title", "Selected work")} link={text(c, "buttonLabel") ? { href: pageHref(site, "portfolio", "#work"), label: text(c, "buttonLabel") } : undefined} intro={text(c, "intro")} />
          <LensGallery frames={frames} strip={section.variant === "strip"} empty={empty} />
        </>,
        "work",
      );
    }

    case "pricing": {
      const rows = items<{ name?: string; text?: string; price?: string; photo?: string }>(c);

      if (section.variant === "list") {
        return (
          <section id="services" className={first ? "pt-6" : pad}>
            <div className="an-bleed py-14 md:py-24" style={{ background: "var(--ln-band)", color: "var(--ln-bandtx)" }}>
              <div className="an-wrap grid gap-10 md:grid-cols-[4fr_8fr] md:gap-16">
                <div className="flex flex-col justify-between gap-8">
                  <div className="flex flex-col gap-4">
                    {text(c, "eyebrow") && <span className="ln-cap opacity-60">{text(c, "eyebrow")}</span>}
                    <h2 className="an-big m-0 text-[clamp(36px,5vw,64px)] leading-[.98]"><Em title={text(c, "title", "What I shoot")} /></h2>
                    {text(c, "intro") && <p className="ln-ui m-0 max-w-[300px] text-[15px] leading-[1.6] opacity-70">{text(c, "intro")}</p>}
                  </div>
                  {text(c, "buttonLabel") && <a href={pageHref(site, "portfolio", "#work")} className="ln-ui self-start text-[15px] font-semibold text-inherit underline underline-offset-4">{text(c, "buttonLabel")} ↗</a>}
                </div>
                <LensList rows={rows.map((r) => ({ name: String(r.name ?? ""), text: String(r.text ?? ""), price: String(r.price ?? ""), photo: safeUrl(r.photo) ?? "", href: bookWith(book, String(r.name ?? "")) }))} />
              </div>
            </div>
          </section>
        );
      }

      const star = rows.length === 3 ? 1 : -1;
      return wrap(
        <>
          <Heading cap={text(c, "eyebrow", "Packages")} title={text(c, "title", "Ways to work together")} intro={text(c, "intro")} />
          <div className="grid gap-3 md:grid-cols-3 md:gap-5">
            {rows.map((r, i) => {
              const hot = i === star;
              return (
                <article key={i} className="ln-pack an-rv relative flex flex-col gap-6 rounded-[24px] border p-6 md:gap-8 md:rounded-[32px] md:p-9" style={hot ? { background: "var(--ln-band)", color: "var(--ln-bandtx)", borderColor: "transparent" } : cardStyle}>
                  {hot && text(c, "badge", "Most booked") && <span className="ln-cap ln-ui absolute right-6 top-6 rounded-full bg-white px-3 py-1.5 text-[#111] md:right-9 md:top-8">{text(c, "badge", "Most booked")}</span>}
                  <div className="flex flex-col gap-2">
                    <span className="ln-cap opacity-60">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="an-big m-0 text-[32px] leading-none md:text-[40px]">{r.name}</h3>
                  </div>
                  {r.price && <strong className="ln-it text-[30px] leading-none md:text-[38px]">{r.price}</strong>}
                  <ul className="ln-ui m-0 flex list-none flex-col gap-2.5 p-0 text-[15px] leading-[1.45]">
                    {lines(r.text ?? "").map((l, k) => (
                      <li key={k} className="flex gap-2.5"><span aria-hidden="true">✓</span><span style={k === 0 ? undefined : { opacity: 0.72 }}>{l}</span></li>
                    ))}
                  </ul>
                  <a href={bookWith(book, r.name ?? "")} className="ln-ui ln-pill mt-auto flex min-h-[54px] items-center justify-between rounded-full border px-6 font-bold no-underline" style={hot ? { background: "#fff", color: "#111", borderColor: "transparent" } : { borderColor: "var(--an-line)" }}>
                    <span>{text(c, "buttonLabel", "Book this")}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </article>
              );
            })}
          </div>
        </>,
        "packages",
      );
    }

    case "about": {
      const stats = items<{ value?: string; label?: string }>(c);
      const body = text(c, "text");
      const still = !isOn(section, "animations");
      const numbers = stats.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5 md:gap-4">
          {stats.slice(0, 3).map((s, i) => (
            <div key={i} className="an-rv flex flex-col gap-1.5 rounded-[18px] border p-4 md:rounded-[24px] md:p-6" style={cardStyle}>
              <span className="an-big text-[34px] leading-none md:text-[52px]">{s.value}</span>
              <span className="ln-ui text-[13px] leading-[1.35] md:text-[15px]" style={muted}>{s.label}</span>
            </div>
          ))}
        </div>
      );
      if (section.variant === "portrait") {
        return wrap(
          <div className="grid items-center gap-7 md:grid-cols-[5fr_7fr] md:gap-16">
            <div className="an-rv relative">
              <Photo src={c.photo} label="you, behind the camera" className="h-[380px] rounded-[24px] md:h-[620px] md:rounded-[32px]" />
              {text(c, "caption") && <span className="ln-ui absolute bottom-4 left-4 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#111]">{text(c, "caption")}</span>}
            </div>
            <div className="flex flex-col gap-7 md:gap-10">
              {text(c, "eyebrow") && <span className="ln-cap" style={muted}>{text(c, "eyebrow")}</span>}
              <LensStatement text={body} still={still} className="an-big m-0 text-[28px] leading-[1.14] md:text-[clamp(30px,3.5vw,48px)]" />
              {numbers}
            </div>
          </div>,
          "about",
        );
      }
      return wrap(
        <div className="flex flex-col gap-9 md:gap-14">
          {text(c, "eyebrow") && <span className="ln-cap" style={muted}>{text(c, "eyebrow")}</span>}
          <LensStatement text={body} still={still} className="an-big m-0 max-w-[1100px] text-[30px] leading-[1.1] md:text-[clamp(34px,4.8vw,66px)]" />
          {numbers}
        </div>,
        "about",
      );
    }

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading cap={text(c, "eyebrow", "How it works")} title={text(c, "title", "From hello to gallery")} intro={text(c, "intro")} />
          <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={i} className="an-rv flex min-h-[240px] flex-col justify-between gap-10 rounded-[22px] border p-6 md:min-h-[300px] md:rounded-[28px] md:p-7" style={cardStyle}>
                <span className="ln-it text-[72px] leading-[.8] md:text-[96px]">{i + 1}</span>
                <div className="flex flex-col gap-2">
                  <h3 className="an-big m-0 text-[24px] leading-[1.05] md:text-[28px]">{s.title}</h3>
                  <p className="ln-ui m-0 text-[15px] leading-[1.55]" style={muted}>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </>,
      );
    }

    case "reviews": {
      const list = items<{ name?: string; text?: string; role?: string }>(c);
      return wrap(
        <div className="an-rv grid items-center gap-7 rounded-[28px] border p-6 md:grid-cols-[1fr_2fr] md:gap-14 md:rounded-[40px] md:p-14" style={cardStyle}>
          <div className="flex flex-col gap-3.5">
            <span className="ln-cap" style={muted}>{text(c, "badge", "Kind words")}</span>
            <h2 className="an-big m-0 text-[40px] leading-[.95] md:text-[60px]"><Em title={text(c, "title", "Kind words")} /></h2>
            {text(c, "intro") && <p className="ln-ui m-0 text-[15px] leading-[1.55]" style={muted}>{text(c, "intro")}</p>}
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
          <h2 className="an-big an-rv m-0 text-[clamp(40px,6.4vw,88px)] leading-[.95]"><Em title={text(c, "title", "Good to know")} /></h2>
          <div className="flex flex-col gap-2.5">
            {faqs.map((f, i) => (
              <details key={i} open={i === 0} className="an-faq rounded-[20px] border px-5 md:px-6" style={cardStyle}>
                <summary className="flex min-h-[68px] items-center justify-between gap-3 text-lg font-semibold md:min-h-[76px] md:text-xl">
                  <span className="ln-ui">{f.q} <sup className="text-[11px] opacity-50">[{String(i + 1).padStart(2, "0")}]</sup></span>
                  <span className="an-plus ln-ui flex size-9 flex-none items-center justify-center rounded-full border text-xl" style={lineBorder} aria-hidden="true">+</span>
                </summary>
                <p className="ln-ui mb-6 mt-0 max-w-[620px] text-base leading-[1.6]" style={muted}>{f.a}</p>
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
      const dates = items<{ name?: string; text?: string }>(c).filter((d) => d.name);
      return wrap(
        <div className="an-rv grid gap-8 rounded-[28px] border p-5 md:grid-cols-2 md:gap-14 md:rounded-[44px] md:p-14" style={cardStyle}>
          <div className="flex flex-col justify-between gap-8 md:gap-10">
            <div className="flex flex-col gap-4">
              {text(c, "eyebrow") && <span className="ln-cap" style={muted}>{text(c, "eyebrow")}</span>}
              <h2 className="an-big m-0 text-[clamp(44px,7vw,92px)] leading-[.92]"><Em title={text(c, "title", "Let's make something.")} /></h2>
              <p className="ln-ui m-0 max-w-[420px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro", "Tell us the date, the place and what you have in mind.")}</p>
            </div>
            {dates.length > 0 && (
              <div className="flex flex-col gap-3">
                <span className="ln-cap" style={muted}>{text(c, "datesTitle", "Open dates")}</span>
                <div className="ln-ui flex flex-wrap gap-2">
                  {dates.slice(0, 12).map((d, i) => {
                    const taken = /book|full|taken|sold/i.test(d.text ?? "");
                    return (
                      <span key={i} className={cn("ln-date flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold", taken && "taken")} style={lineBorder}>
                        <span className="size-2 rounded-full" style={{ background: taken ? "var(--an-mu)" : "#3BA55D" }} aria-hidden="true" />
                        {d.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
            {rows.length > 0 && (
              <div className="ln-ui flex flex-col border-t" style={lineBorder}>
                {rows.map(([label, value, href]) => (
                  <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex min-h-16 items-center justify-between gap-3 border-b text-[17px] no-underline" style={lineBorder}>
                    <span style={muted}>{label}</span>
                    <strong className="font-semibold">{value}</strong>
                  </a>
                ))}
              </div>
            )}
          </div>
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Send enquiry")} thanks={text(c, "thanks", "Thank you. We will reply shortly to confirm your date.")} note={text(c, "note", "No payment needed to ask.")} service="Booking enquiry" messagePlaceholder="Date, place and what you have in mind" prefillParam="package" />
        </div>,
        "book",
      );
    }

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "contact");

    case "team": {
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading cap={text(c, "eyebrow", "The team")} title={text(c, "title", "The people behind the lens")} intro={text(c, "intro")} />
          <div className="grid gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {people.map((p, i) => (
              <div key={i} className="an-rv overflow-hidden rounded-[24px] border md:rounded-[28px]" style={cardStyle}>
                <Photo src={p.photo} label="team member" className="h-[320px] md:h-[400px]" />
                <div className="p-5">
                  <strong className="an-big text-[24px]">{p.name}</strong>
                  <div className="ln-ui mt-0.5 text-sm" style={muted}>{p.role}</div>
                  {p.text && <p className="ln-ui mb-0 mt-2.5 text-sm leading-[1.6]" style={muted}>{p.text}</p>}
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
          <Heading cap={text(c, "eyebrow", "Prints")} title={text(c, "title", "Prints and albums")} intro={text(c, "intro")} />
          {all.length === 0 ? (
            <p className="ln-ui m-0 text-[15px]" style={muted}>Products will show here.</p>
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
  const photos = (Array.isArray(c.photos) ? (c.photos as unknown[]) : []).map((p) => safeUrl(p)).filter((p): p is string => !!p);
  const single = safeUrl(c.photo);
  if (single && photos.length === 0) photos.push(single);

  return (
    <LensHero
      photos={photos}
      badge={text(c, "badge")}
      start={text(c, "headlineStart", "Light,")}
      end={text(c, "headlineEnd", "held still.")}
      intro={text(c, "intro")}
      primary={<SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Book a shoot" fallbackHref={pageHref(site, "book", "#book")} className="ln-pill min-h-12 gap-2 rounded-full px-6 font-bold" filled={{ background: "#fff", color: "#111" }} />}
      secondary={<SiteButton site={site} c={c} labelKey="secondaryLabel" fallbackLabel="See the work" fallbackHref={pageHref(site, "portfolio", "#work")} defaultLook="outline" arrow={false} className="ln-pill min-h-12 rounded-full px-5 font-semibold text-white" outline={{ borderColor: "rgba(255,255,255,.5)" }} />}
      place={text(c, "place")}
      still={!isOn(section, "animations")}
    />
  );
}

function Visit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, email, address, hours } = site.contact;
  const rows = [["Studio", address], ["Hours", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const directions = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
  return (
    <div className="grid items-center gap-7 md:grid-cols-2 md:gap-12">
      <MapBox address={address} className="rounded-[24px] md:rounded-[32px]" height="clamp(260px, 40vw, 480px)" />
      <div className="flex flex-col gap-[18px]">
        <h2 className="an-big an-rv m-0 text-[clamp(44px,6.6vw,88px)] leading-[.95]"><Em title={text(c, "title", "Come say hello.")} /></h2>
        <div className="ln-ui">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="ln-ui ln-pill min-h-[54px] self-start rounded-full px-[26px] font-bold" />}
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
  const head = "ln-cap opacity-55";
  const dim = { opacity: 0.55 } as const;

  return (
    <footer className="an-bleed ln-ui mt-[72px] overflow-hidden md:mt-[120px]" style={{ background: "var(--ln-band)", color: "var(--ln-bandtx)", ...ft.style }}>
      <div className="an-wrap pt-14 md:pt-20">
        {ft.showTagline && <p className="an-big m-0 max-w-[900px] text-[clamp(36px,6vw,80px)] leading-[.98]"><Em title={ft.tagline || "Let's capture your best moment"} /></p>}
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 border-t pt-8 md:mt-14 md:grid-cols-4 md:gap-8" style={{ borderColor: ft.line ?? "rgba(255,255,255,.16)" }}>
          {ft.showContact && (
          <div className="flex flex-col gap-3 text-base">
            <strong className={head}>Contact</strong>
            {email && <a href={`mailto:${email}`} className="text-inherit no-underline">{email}</a>}
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="text-inherit no-underline">{phone}</a>}
            {address && <span style={dim}>{address}</span>}
            {hours && <span style={dim}>{hours}</span>}
          </div>
          )}
          {ft.showMenu && (
          <div className="flex flex-col gap-3 text-base">
            <strong className={head}>Menu</strong>
            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="text-inherit no-underline">{p.title}</a>)}
            {(site.products?.length ?? 0) > 0 && <a href={`${site.basePath ?? ""}/shop/order`} className="text-inherit no-underline">Check an order</a>}
          </div>
          )}
          {ft.showSocial && (
          <div className="flex flex-col gap-3 text-base">
            <strong className={head}>Social</strong>
            {site.social.length === 0 && <span style={dim}>—</span>}
            {site.social.map((s) => <a key={s.platform} href={s.url} className="text-inherit no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
          </div>
          )}
          <div className="col-span-2 flex flex-col gap-3 text-sm md:col-span-1 md:col-start-4 md:items-end md:text-right" style={dim}>
            {ft.links.map((l) => <a key={`${l.label}${l.url}`} href={l.url} target="_blank" rel="noopener noreferrer" className="text-inherit no-underline">{l.label}</a>)}
            <span>{ft.customCopyright ?? `© ${new Date().getFullYear()} ${site.title}`}</span>
            {ft.credit && <a href={ft.credit.url} className="text-inherit no-underline">{ft.credit.text}</a>}
          </div>
        </div>
      </div>
      <div className="an-wrap mt-10 md:mt-14">
        <div className="an-big ln-mark select-none" aria-hidden="true">{site.title}</div>
      </div>
    </footer>
  );
}
