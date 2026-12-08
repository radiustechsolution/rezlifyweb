import type { ReactNode } from "react";
import type { PublishedPage, PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "../anchor/anchor.css";
import "./studio.css";
import { items, isOn, pageHref, safeUrl, slugHref, text } from "../anchor/helpers";
import { BookingForm } from "./BookingForm";
import { studioVars } from "./theme";

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;

/** Studio: a calm, professional website for service businesses. Draws one page of a published site. */
export function Studio({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root st-root", still && "an-still")} style={studioVars(site) as React.CSSProperties}>
      <div className="an-wrap">
        <Header site={site} page={page} />
        {page.sections.map((section, i) => <Section key={section.id} section={section} site={site} first={i === 0} />)}
      </div>
      <Footer site={site} />
    </div>
  );
}

/* --------------------------------- pieces --------------------------------- */

const bookHref = (site: PublishedSite, service?: string) => {
  const base = pageHref(site, "book", "#book");
  return service ? `${base}${base.includes("?") ? "&" : "?"}service=${encodeURIComponent(service)}#book` : `${base}#book`;
};

function Header({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  const menu = site.pages.filter((p) => p.showInMenu && p.key !== "book");
  return (
    <header className="flex items-center justify-between gap-3 py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:py-5">
      <a href={slugHref(site, "")} className="an-big flex items-center gap-2 text-xl no-underline md:text-2xl">
        <span className="block size-3 rounded-[4px]" style={{ background: "var(--an-act)" }} />
        {site.title}
      </a>
      <nav aria-label="Pages" className="hidden gap-0.5 text-[15px] font-medium md:flex">
        {menu.map((p) => (
          <a key={p.key} href={slugHref(site, p.slug)} className="flex min-h-11 items-center px-4 no-underline" style={p.key === page.key ? undefined : muted} aria-current={p.key === page.key ? "page" : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
      <div className="flex justify-end">
        <a href={bookHref(site)} className="an-btn flex min-h-[42px] items-center whitespace-nowrap rounded-full px-5 text-sm font-bold no-underline md:min-h-[46px] md:px-[24px] md:text-[15px]" style={accentBg}>
          Book now
        </a>
      </div>
    </header>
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

function Heading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="an-rv mb-5 flex flex-col gap-2 md:mb-9 md:flex-row md:items-end md:justify-between md:gap-8">
      <h2 className="an-big m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{title}</h2>
      {intro && <p className="m-0 max-w-[380px] text-[15px] leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
    </div>
  );
}

const pad = "pt-14 md:pt-24";

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-4 md:pt-8" : pad}>
      {children}
    </section>
  );

  switch (section.type) {
    case "hero":
      return section.variant === "banner" ? wrap(<HeroBanner c={c} site={site} />) : wrap(<HeroSplit c={c} site={site} />);

    case "stats": {
      const points = items<{ value?: string; label?: string }>(c);
      return wrap(
        <div className="an-rv grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {points.map((p, i) => (
            <div key={i} className="rounded-[16px] border p-4 md:p-5" style={cardStyle}>
              <strong className="block text-base md:text-lg">{p.value}</strong>
              <span className="mt-1 block text-[13px] leading-snug md:text-[14px]" style={muted}>{p.label}</span>
            </div>
          ))}
        </div>,
      );
    }

    case "pricing": {
      const rows = items<{ name?: string; text?: string; price?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "What we do")} intro={text(c, "intro")} />
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {rows.map((r, i) => (
              <li key={i} className="an-rv st-card flex flex-col gap-3 rounded-[18px] border p-5 md:flex-row md:items-center md:justify-between md:gap-6 md:p-6" style={cardStyle}>
                <div className="min-w-0 flex-1">
                  <h3 className="an-big m-0 text-[22px] leading-tight">{r.name}</h3>
                  {r.text && <p className="mb-0 mt-1.5 text-[15px] leading-[1.55]" style={muted}>{r.text}</p>}
                </div>
                <div className="flex items-center justify-between gap-4 md:justify-end">
                  {r.price && <strong className="text-[18px]" style={{ color: "var(--an-act)" }}>{r.price}</strong>}
                  <a href={bookHref(site, r.name)} className="an-btn flex min-h-11 items-center rounded-full px-5 text-sm font-bold no-underline" style={accentBg}>Book</a>
                </div>
              </li>
            ))}
          </ul>
        </>,
        "services",
      );
    }

    case "about":
      return section.variant === "statement" ? wrap(<Statement c={c} />) : wrap(<AboutSplit c={c} />);

    case "team": {
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Meet the team")} intro={text(c, "intro")} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {people.map((p, i) => (
              <div key={i} className="an-rv st-card overflow-hidden rounded-[20px] border" style={cardStyle}>
                <Photo src={p.photo} label={p.name ?? "team member"} className="aspect-[4/3] w-full" />
                <div className="p-5">
                  <h3 className="an-big m-0 text-[22px] leading-tight">{p.name}</h3>
                  {p.role && <span className="mt-1 block text-[14px] font-semibold" style={{ color: "var(--an-act)" }}>{p.role}</span>}
                  {p.text && <p className="mb-0 mt-2 text-[15px] leading-[1.55]" style={muted}>{p.text}</p>}
                </div>
              </div>
            ))}
          </div>
        </>,
      );
    }

    case "steps": {
      const steps = items<{ title?: string; text?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "How it works")} />
          <div className="grid gap-3 md:grid-cols-4 md:gap-5">
            {steps.map((s, i) => (
              <div key={i} className="an-rv rounded-[18px] border p-5 md:p-6" style={cardStyle}>
                <span className="flex size-10 items-center justify-center rounded-[12px] text-base font-extrabold" style={accentBg}>{i + 1}</span>
                <h3 className="an-big mb-0 mt-4 text-[22px] leading-tight">{s.title}</h3>
                <p className="mb-0 mt-2 text-[15px] leading-[1.6]" style={muted}>{s.text}</p>
              </div>
            ))}
          </div>
        </>,
        "how",
      );
    }

    case "reviews": {
      const list = items<{ name?: string; text?: string; role?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "What clients say")} intro={text(c, "intro")} />
          <div className="grid gap-3 md:grid-cols-3 md:gap-5">
            {list.map((r, i) => (
              <figure key={i} className="an-rv m-0 flex flex-col gap-4 rounded-[18px] border p-5 md:p-6" style={cardStyle}>
                <span aria-hidden="true" className="text-lg tracking-widest" style={{ color: "var(--an-act)" }}>★★★★★</span>
                <blockquote className="m-0 text-[16px] leading-[1.6]">{r.text}</blockquote>
                <figcaption className="mt-auto text-[14px]">
                  <strong>{r.name}</strong>
                  {r.role && <span style={muted}> · {r.role}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </>,
        "reviews",
      );
    }

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null];
      return wrap(
        <>
          <Heading title={text(c, "title", "Our work")} intro={text(c, "intro")} />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
            {shown.map((p, i) => (
              <Photo key={i} src={p} label="our work" className="st-card h-[160px] rounded-[16px] md:h-[300px] md:rounded-[22px]" />
            ))}
          </div>
        </>,
      );
    }

    case "faq": {
      const faqs = items<{ q?: string; a?: string }>(c);
      return wrap(
        <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-12">
          <Heading title={text(c, "title", "Good to know")} />
          <div className="flex flex-col gap-3">
            {faqs.map((f, i) => (
              <details key={i} className="an-faq rounded-[14px] border px-5" style={cardStyle}>
                <summary className="flex min-h-[62px] items-center justify-between gap-4 text-base font-bold md:text-[18px]">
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

    case "booking": {
      const services = text(c, "services").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30);
      return wrap(
        <div className="an-rv grid gap-6 md:grid-cols-[5fr_7fr] md:gap-12">
          <div className="flex flex-col gap-3">
            <h2 className="an-big m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{text(c, "title", "Book or ask us anything")}</h2>
            <p className="m-0 text-[16px] leading-[1.6] md:text-[18px]" style={muted}>{text(c, "intro", "Fill this in and we will call you soon.")}</p>
            {(site.contact.phone || site.contact.email) && (
              <p className="m-0 text-[15px]" style={muted}>
                Prefer to talk? {site.contact.phone && <a href={`tel:${site.contact.phone.replace(/[^\d+]/g, "")}`} className="font-bold" style={{ color: "var(--an-act)" }}>{site.contact.phone}</a>}
              </p>
            )}
          </div>
          <div className="rounded-[22px] border p-5 md:p-7" style={cardStyle}>
            <BookingForm site={site.name} enabled={!site.basePath} services={services} buttonLabel={text(c, "buttonLabel", "Send")} thanks={text(c, "thanks", "Thank you! We will call you soon.")} />
          </div>
        </div>,
        "book",
      );
    }

    case "contact":
      return wrap(<Find c={c} site={site} />, "contact");

    case "cta":
      return wrap(
        <div className="an-rv flex flex-col items-start gap-4 rounded-[26px] p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:p-12" style={accentBg}>
          <div>
            <h2 className="an-big m-0 text-[clamp(28px,5vw,52px)] leading-[1.04]">{text(c, "title", "Ready when you are")}</h2>
            {text(c, "text") && <p className="mb-0 mt-3 max-w-[460px] text-[16px] leading-[1.55] opacity-90">{text(c, "text")}</p>}
          </div>
          <a href={bookHref(site)} className="an-btn flex min-h-[54px] items-center rounded-full px-8 text-[16px] font-extrabold no-underline" style={{ background: "var(--an-btnt)", color: "var(--an-btn)" }}>
            {text(c, "buttonLabel", "Book now")} ↗
          </a>
        </div>,
      );

    case "text":
      return wrap(<Statement c={{ before: text(c, "text") }} />);

    default:
      return null;
  }
}

/* --------------------------------- heroes --------------------------------- */

function Buttons({ c, site, light }: { c: Record<string, unknown>; site: PublishedSite; light?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <a href={bookHref(site)} className="an-btn flex min-h-[52px] items-center rounded-full px-7 text-base font-bold no-underline md:min-h-[58px]" style={accentBg}>
        {text(c, "primaryLabel", "Book now")} ↗
      </a>
      <a href={pageHref(site, "services", "#services")} className={cn("flex min-h-[52px] items-center rounded-full border-[1.5px] px-[26px] font-semibold no-underline md:min-h-[58px]", light && "border-white/60")} style={light ? undefined : lineBorder}>
        {text(c, "secondaryLabel", "See our prices")}
      </a>
    </div>
  );
}

function HeroSplit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1.1fr_1fr] md:gap-12">
      <div className="flex flex-col gap-4 md:gap-6">
        {text(c, "eyebrow") && <span className="text-[13px] font-semibold md:text-[15px]" style={{ color: "var(--an-act)" }}>{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 text-[clamp(38px,6.8vw,84px)] leading-[1]">{text(c, "headline", "Quality service you can trust.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-xl" style={muted}>{text(c, "intro")}</p>
        <Buttons c={c} site={site} />
      </div>
      <Photo src={c.photo} label="your work" className="aspect-[4/3] w-full rounded-[22px] md:aspect-[4/5] md:rounded-[32px]" />
    </div>
  );
}

function HeroBanner({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  return (
    <div className="relative flex min-h-[460px] items-end overflow-hidden rounded-[22px] md:min-h-[600px] md:rounded-[32px]">
      <Photo src={c.photo} label="your work" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.1) 0%, rgba(0,0,0,.72) 100%)" }} />
      <div className="relative flex w-full flex-col gap-4 p-6 text-white md:gap-5 md:p-12">
        {text(c, "eyebrow") && <span className="text-[13px] font-semibold opacity-85 md:text-[15px]">{text(c, "eyebrow")}</span>}
        <h1 className="an-big m-0 max-w-[900px] text-[clamp(36px,6.6vw,80px)] leading-[1]">{text(c, "headline", "Quality service you can trust.")}</h1>
        <p className="m-0 max-w-[520px] text-base leading-[1.6] opacity-90 md:text-xl">{text(c, "intro")}</p>
        <Buttons c={c} site={site} light />
      </div>
    </div>
  );
}

/* -------------------------------- sections -------------------------------- */

function AboutSplit({ c }: { c: Record<string, unknown> }) {
  return (
    <div className="an-rv grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <Photo src={c.photo} label="you at work" className="aspect-[4/3] w-full rounded-[22px] md:rounded-[30px]" />
      <div className="flex flex-col gap-4">
        <h2 className="an-big m-0 text-[clamp(28px,4.6vw,52px)] leading-[1.04]">{text(c, "title", "About us")}</h2>
        <p className="m-0 whitespace-pre-line text-base leading-[1.7] md:text-lg" style={muted}>{text(c, "text")}</p>
      </div>
    </div>
  );
}

function Statement({ c }: { c: Record<string, unknown> }) {
  return (
    <p className="an-rv an-big m-0 max-w-[1000px] text-[26px] leading-[1.15] md:text-[clamp(26px,4.2vw,50px)]">
      {text(c, "before")}
      {text(c, "highlight") && <span style={{ color: "var(--an-act)" }}>{text(c, "highlight")}</span>}
      {text(c, "after")}
    </p>
  );
}

function Find({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Opening times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  const reach = wa ?? (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : email ? `mailto:${email}` : null);

  return (
    <div className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col gap-5">
        <h2 className="an-big an-rv m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{text(c, "title", "Find us")}</h2>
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
            <a href={reach} className="an-btn flex min-h-14 items-center justify-center rounded-full text-base font-bold no-underline" style={accentBg}>{text(c, "buttonLabel", "Chat with us")} ↗</a>
            {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
          </div>
        )}
      </div>
      <div className="an-ph flex-col gap-3 rounded-[22px] md:rounded-[30px]" style={{ height: "clamp(240px, 42vw, 480px)" }}>
        <span>{address ?? "Your address will show here"}</span>
        {address && (
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} className="rounded-full px-5 py-2.5 text-sm font-bold no-underline" style={accentBg} target="_blank" rel="noopener noreferrer">
            Open in Maps ↗
          </a>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

function Footer({ site }: { site: PublishedSite }) {
  const menu = site.pages.filter((p) => p.showInMenu);
  const { phone, email } = site.contact;
  const label = (platform: string) => platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <footer className="mt-14 border-t pt-8 md:mt-24 md:pt-12" style={lineBorder}>
      <div className="an-wrap grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:gap-8">
        <div className="col-span-2 flex max-w-[320px] flex-col gap-3 md:col-span-1">
          <span className="an-big flex items-center gap-2 text-xl"><span className="block size-3 rounded-[4px]" style={{ background: "var(--an-act)" }} />{site.title}</span>
          {site.tagline && <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{site.tagline}</p>}
        </div>
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>PAGES</strong>
          {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
        </div>
        <div className="flex flex-col gap-3 text-[15px]">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>FOLLOW</strong>
          {site.social.length === 0 && <span style={muted}>—</span>}
          {site.social.map((s) => <a key={s.platform} href={s.url} className="no-underline" target="_blank" rel="noopener noreferrer">{label(s.platform)}</a>)}
        </div>
        <div className="col-span-2 flex flex-col gap-3 text-[15px] md:col-span-1">
          <strong className="text-xs tracking-[.1em]" style={{ color: "var(--an-act)" }}>CONTACT</strong>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="no-underline">{phone}</a>}
          {email && <a href={`mailto:${email}`} className="no-underline">{email}</a>}
        </div>
      </div>
      <div className="an-wrap mt-8 flex justify-between pb-8 text-[13px]" style={muted}>
        <span>© {site.title}</span>
        <a href="https://rezlify.com" className="no-underline">Website by Rezlify</a>
      </div>
    </footer>
  );
}
