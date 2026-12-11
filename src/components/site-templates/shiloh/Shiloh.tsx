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
import "./shiloh.css";
import { isOn, items, pageHref, safeUrl, slugHref, text, productsFor, headerContent } from "../anchor/helpers";
import { SiteButton, SeeAll, hasSeeAll } from "../shared/btn";
import { BasketButton, BasketProvider } from "../anchor/Basket";
import { OrderLookup } from "../anchor/OrderLookup";
import { ProductPage } from "../anchor/Product";
import { MapBox } from "../shared/MapBox";
import { SiteMark } from "../shared/SiteMark";
import { PlayVideo } from "../shared/PlayVideo";
import { PrayerForm } from "../grace/PrayerForm";
import { Countdown } from "./Countdown";
import { GiveAmounts } from "./GiveAmounts";
import { Programs } from "./Programs";
import { shilohVars } from "./theme";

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

/** Shiloh: a lively, welcoming church website with a live service and countdown. Draws one page of a published site. */
export function Shiloh({ site, page, product, lookup }: { site: PublishedSite; page: PublishedPage; product?: PublishedProduct; lookup?: boolean }) {
  const still = page.sections.some((s) => !isOn(s, "animations"));

  return (
    <div className={cn("an-root gr-root sh-root", archivo.variable, still && "an-still gr-still sh-still")} style={shilohVars(site) as React.CSSProperties}>
      <BasketProvider site={site.name} enabled={!site.basePath}>
        <div className="an-wrap">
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

function Logo({ site }: { site: PublishedSite }) {
  return (
    <span className="an-big flex items-center gap-2 text-[22px] leading-none md:text-[26px]">
      <SiteMark site={site}>
        <span className="block size-[26px] rounded-full" style={{ background: "linear-gradient(135deg, #FFB38A, #FF7A59)" }} aria-hidden="true" />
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
        <SiteButton site={site} c={headerContent(site)} labelKey="headerLabel" fallbackLabel="Give" fallbackHref={pageHref(site, "give", "#give")} className="min-h-[44px] whitespace-nowrap rounded-full px-5 text-sm font-bold md:min-h-[46px] md:px-[22px] md:text-[15px]" filled={accentBg} />
      </div>
    </header>
  );
}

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

function Section({ section, site, first }: { section: PublishedSection; site: PublishedSite; first: boolean }): ReactNode {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const wrap = (children: ReactNode, id?: string) => (
    <section id={id} className={first ? "pt-2 md:pt-6" : pad}>
      <SectionBand c={c} type={section.type}>{children}</SectionBand>
    </section>
  );

  switch (section.type) {
    case "hero":
      return <Hero section={section} site={site} />;

    case "services": {
      const days = items<{ day?: string; name?: string; time?: string; text?: string; photo?: string }>(c);
      // A list of plain times (day and time only) still shows, as small cards.
      const plain = items<{ label?: string; value?: string }>(c);
      if (days.length > 0 && days.some((d) => d.name)) {
        return wrap(
          <>
            <Heading title={text(c, "title", "Every week, together")} intro={text(c, "intro", "Choose a day to see what happens.")} />
            <Programs list={days} href={visit} button={text(c, "buttonLabel", "Plan your visit")} />
          </>,
          "programs",
        );
      }
      return wrap(
        <div className="grid gap-3.5 md:grid-cols-3">
          {plain.map((r, i) => (
            <div key={i} className="an-rv rounded-[20px] border p-5 md:px-6" style={cardStyle}>
              <div className="text-xs font-bold tracking-[.08em]" style={{ color: "var(--an-act)" }}>{String(r.label ?? "").toUpperCase()}</div>
              <div className="an-big mt-1 text-2xl md:text-[26px]">{r.value}</div>
            </div>
          ))}
        </div>,
      );
    }

    case "faq":
      return section.variant === "numbered" ? wrap(<Beliefs c={c} />) : wrap(<Know c={c} />);

    case "team": {
      const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Our leaders")} intro={text(c, "intro")} />
          <div className="grid gap-3.5 md:grid-cols-3 md:gap-[18px]">
            {people.map((p, i) => (
              <div key={i} className="sh-card an-rv rounded-[24px] border md:rounded-[28px]" style={cardStyle}>
                <Photo src={p.photo} label="leader" className="h-[300px] md:h-[400px]" />
                <div className="p-5 md:p-[22px]">
                  <strong className="text-xl">{p.name}</strong>
                  <div className="mt-0.5 text-sm" style={muted}>{p.role}</div>
                  {p.text && <p className="mb-0 mt-2.5 text-sm leading-[1.6]" style={muted}>{p.text}</p>}
                </div>
              </div>
            ))}
          </div>
        </>,
        "leaders",
      );
    }

    case "gallery": {
      const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
      const shown = Array.from({ length: 6 }, (_, i) => photos[i] ?? null);
      // Two tall photos and four small ones, as in the design; on a phone they sit in two even columns.
      const tall = [0, 3];
      return wrap(
        <>
          <Heading title={text(c, "title", "Life at church")} intro={text(c, "intro", "A few moments from our community.")} />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3.5">
            {shown.map((p, i) => (
              <div key={i} className={cn(tall.includes(i) && "md:row-span-2")}>
                <Photo src={p} label="church life" className={cn("sh-card an-rv h-[170px] rounded-[18px] md:rounded-3xl", tall.includes(i) ? "md:h-[574px]" : "md:h-[280px]")} />
              </div>
            ))}
          </div>
        </>,
        "life",
      );
    }

    case "sermons": {
      const series = items<{ title?: string; count?: string; photo?: string; link?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Sermon series")} intro={text(c, "intro", "Catch up on any message.")} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {series.map((s, i) => (
              <a key={i} href={safeUrl(s.link) ?? pageHref(site, "messages", "#series")} className="sh-card an-rv block rounded-[20px] no-underline md:rounded-[26px]">
                <Photo src={s.photo} label="series art" className="h-[240px] md:h-[380px]" />
                <div aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 45%, rgba(26,18,38,.9))" }} />
                <div className="absolute inset-x-4 bottom-4 text-white md:inset-x-[18px] md:bottom-[18px]">
                  <div className="text-xs font-bold tracking-[.1em] opacity-80">{String(s.count ?? "").toUpperCase()}</div>
                  <div className="an-big mt-1 text-xl leading-tight md:text-[28px]">{s.title}</div>
                </div>
              </a>
            ))}
          </div>
        </>,
        "series",
      );
    }

    case "give": {
      const amounts = giftAmounts(text(c, "amounts", "5,000, 10,000, 25,000, 50,000"));
      const href = safeUrl(c.giveLink) ?? visit;
      return wrap(
        <div className="an-rv grid items-center gap-7 rounded-[28px] p-6 text-white md:grid-cols-2 md:gap-12 md:rounded-[40px] md:p-14" style={{ background: "linear-gradient(135deg, #FF7A59, #7A2E6B)" }}>
          <div className="flex flex-col gap-4">
            <h2 className="an-big m-0 text-[clamp(44px,7vw,84px)] leading-[.98]">{text(c, "title", "Give with a glad heart.")}</h2>
            <p className="m-0 max-w-[420px] text-base leading-[1.55] opacity-90 md:text-lg">{text(c, "text")}</p>
          </div>
          <GiveAmounts amounts={amounts} href={href} button={text(c, "primaryLabel", "Give now")} note={text(c, "note", "Tithe, offering or project. No account needed.")} />
        </div>,
        "give",
      );
    }

    case "reviews": {
      const stories = items<{ name?: string; text?: string; role?: string; photo?: string }>(c);
      const [big, ...rest] = stories;
      return wrap(
        <>
          <Heading title={text(c, "title", "Stories of grace")} />
          <div className="grid gap-3.5 md:grid-cols-[7fr_5fr] md:gap-4">
            {big && (
              <figure className="an-rv m-0 flex flex-col justify-between gap-6 rounded-[24px] p-6 md:rounded-[32px] md:p-11" style={{ background: "var(--an-card2)" }}>
                <blockquote className="an-big m-0 text-[26px] leading-[1.18] md:text-[clamp(26px,3.4vw,44px)]">“{big.text}”</blockquote>
                <figcaption className="flex items-center gap-3 text-[15px]" style={muted}>
                  <Photo src={big.photo} label={big.name ?? "member"} quiet className="size-12 flex-none rounded-full" />
                  <span>{big.name}{big.role ? ` · ${big.role}` : ""}</span>
                </figcaption>
              </figure>
            )}
            <div className="flex flex-col gap-3.5 md:gap-4">
              {rest.slice(0, 3).map((s, i) => (
                <figure key={i} className="an-rv m-0 flex flex-col gap-3 rounded-[22px] border p-5 md:rounded-3xl md:p-[26px]" style={cardStyle}>
                  <blockquote className="m-0 text-[17px] leading-[1.6]">“{s.text}”</blockquote>
                  <figcaption className="flex items-center gap-3 text-sm" style={muted}>
                    {safeUrl(s.photo) && <Photo src={s.photo} label={s.name ?? "member"} quiet className="size-10 flex-none rounded-full" />}
                    <span>{s.name}{s.role ? ` · ${s.role}` : ""}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </>,
      );
    }

    case "booking": {
      const { phone, whatsapp } = site.contact;
      const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
      const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
      return wrap(
        <div className="grid items-center gap-7 md:grid-cols-2 md:gap-12">
          <div className="flex flex-col gap-4">
            <h2 className="an-big an-rv m-0 text-[clamp(44px,7vw,80px)] leading-none"><Italic title={text(c, "title", "I’m new here.")} /></h2>
            <p className="m-0 max-w-[440px] text-base leading-[1.6] md:text-lg" style={muted}>{text(c, "intro")}</p>
            <div className="flex flex-wrap gap-2.5">
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="an-btn flex min-h-[52px] items-center rounded-full px-6 font-bold no-underline" style={accentBg}>Message us</a>}
              {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex min-h-[52px] items-center rounded-full border-[1.5px] px-6 font-semibold no-underline" style={lineBorder}>Call</a>}
            </div>
          </div>
          <PrayerForm site={site.name ?? ""} enabled={!site.basePath} buttonLabel={text(c, "buttonLabel", "Connect with us")} thanks={text(c, "thanks", "Thank you. Someone from our welcome team will be in touch.")} note={text(c, "note", "No account needed.")} service="New visitor" messagePlaceholder="Prayer request or message (optional)" messageRequired={false} />
        </div>,
        "connect",
      );
    }

    case "contact":
      return wrap(<ContactBand c={c}>{isContactStyle(section.variant) ? <ContactStyles c={c} site={site} variant={section.variant} /> : <Visit c={c} site={site} />}</ContactBand>, "visit");

    case "events": {
      const events = items<{ day?: string; month?: string; name?: string; time?: string; place?: string }>(c);
      return wrap(
        <>
          <Heading title={text(c, "title", "Coming up")} intro={text(c, "intro")} />
          <div className="border-b" style={lineBorder}>
            {events.map((e, i) => (
              <a key={i} href={visit} className="gr-row an-rv grid grid-cols-[72px_1fr] items-center gap-4 rounded-[14px] border-t px-2 py-4 no-underline md:grid-cols-[110px_1fr] md:gap-7 md:px-4 md:py-6" style={lineBorder}>
                <div className="rounded-2xl border-[1.5px] py-2.5 text-center" style={{ borderColor: "var(--an-act)" }}>
                  <div className="an-big text-[30px] leading-none md:text-[40px]">{e.day}</div>
                  <div className="text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{e.month}</div>
                </div>
                <div>
                  <h3 className="an-big m-0 text-[22px] leading-tight md:text-[32px]">{e.name}</h3>
                  <div className="mt-1 text-sm" style={muted}>{[e.time, e.place].filter(Boolean).join(" · ")}</div>
                </div>
              </a>
            ))}
          </div>
        </>,
        "events",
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

/** "5,000, 10,000" or "5000,10000" or one per line: thousands commas stay inside the amount. */
function giftAmounts(raw: string): string[] {
  const out: string[] = [];
  for (const piece of raw.split(/\s*[;\n|]\s*|,\s+/)) {
    for (const part of piece.split(",")) {
      const t = part.trim();
      if (!t) continue;
      if (/^\d{3}$/.test(t) && out.length > 0 && /^\d{1,3}(,\d{3})*$/.test(out[out.length - 1]) && piece.includes(",")) out[out.length - 1] += `,${t}`;
      else out.push(t);
    }
  }
  return out.slice(0, 6);
}

/* --------------------------------- sections -------------------------------- */

function Hero({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const visit = pageHref(site, "visit", "#visit");
  const watch = safeUrl(c.streamUrl) ?? pageHref(site, "messages", "#series");
  const badge = text(c, "badge");
  const streamBadge = text(c, "streamBadge");

  return (
    <section id="top" className="pt-2 md:pt-6">
      <div className="grid items-end gap-7 md:grid-cols-[7fr_5fr] md:gap-10">
        <div className="flex flex-col gap-5 md:gap-[22px]">
          {badge && (
            <span className="flex items-center gap-2.5 self-start rounded-full border px-3.5 py-2 text-[13px] font-semibold" style={lineBorder}>
              <span className="sh-live block size-[9px] rounded-full" style={{ background: "#FF3B30" }} aria-hidden="true" />
              {badge}
            </span>
          )}
          <h1 className="an-big m-0 text-[clamp(54px,9vw,116px)] leading-[.98]"><Italic title={text(c, "title", "Join us this Sunday.")} /></h1>
          <p className="m-0 max-w-[520px] text-base leading-[1.6] md:text-[19px]" style={muted}>{text(c, "intro")}</p>
        </div>
        <Countdown day={text(c, "serviceDay", "Sunday")} time={text(c, "serviceTime", "10:30 AM")} remindHref={visit} label="NEXT SERVICE STARTS IN" button={text(c, "remindLabel", "Remind me")} />
      </div>

      <div className="an-bleed relative isolate mt-8 flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[28px] text-white md:mt-11 md:min-h-[600px] md:rounded-[40px]">
        <Photo src={c.photo} label="live stream" quiet className="absolute inset-0 -z-20 h-full w-full" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "linear-gradient(180deg, rgba(26,18,38,.35), rgba(26,18,38,.15) 40%, rgba(26,18,38,.85))" }} />
        <div className="mx-auto flex w-full max-w-[1232px] items-center justify-between p-4 md:p-6">
          {streamBadge ? (
            <span className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-extrabold tracking-[.08em]" style={{ background: "#FF3B30" }}>
              <span className="size-[7px] rounded-full bg-white" aria-hidden="true" />
              {streamBadge.toUpperCase()}
            </span>
          ) : <span />}
        </div>
        <PlayVideo url={watch} title="Watch the service" className="absolute left-1/2 top-[38%] flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[28px] no-underline md:top-1/2 md:size-24 md:text-[32px]" style={{ background: "#FF9F7A", color: "#1A1226" }}>▶</PlayVideo>
        <div className="mx-auto flex w-full max-w-[1232px] flex-col justify-between gap-4 p-5 md:flex-row md:items-end md:gap-6 md:p-8">
          <div>
            <div className="text-xs font-bold tracking-[.1em] opacity-80">{text(c, "streamKicker", "SUNDAY CELEBRATION")}</div>
            <div className="an-big mt-1 text-[28px] leading-[1.05] md:text-[44px]">{text(c, "streamTitle")}</div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a href={watch} className="flex min-h-[50px] items-center rounded-full bg-white px-6 font-bold no-underline" style={{ color: "#1A1226" }}>{text(c, "watchLabel", "Watch now")}</a>
            <a href={visit} className="flex min-h-[50px] items-center rounded-full border-[1.5px] px-[22px] font-semibold text-white no-underline" style={{ borderColor: "rgba(255,255,255,.55)" }}>{text(c, "visitLabel", "Visit in person")}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "What we believe": numbered, tap one to read it. */
function Beliefs({ c }: { c: Record<string, unknown> }) {
  const list = items<{ q?: string; a?: string }>(c);
  return (
    <>
      <Heading title={text(c, "title", "What we believe")} />
      <div className="border-b" style={lineBorder}>
        {list.map((b, i) => (
          <details key={i} className="an-rv border-t py-5 md:py-6" style={lineBorder}>
            <summary className="flex cursor-pointer items-center justify-between gap-4">
              <span className="flex items-baseline gap-4 md:gap-6">
                <span className="an-big text-lg md:text-[22px]" style={{ color: "var(--an-act)" }}>{String(i + 1).padStart(2, "0")}</span>
                <span className="an-big text-[24px] leading-tight md:text-[40px]">{b.q}</span>
              </span>
              <span className="sh-plus flex size-10 flex-none items-center justify-center rounded-full text-[22px] md:size-11" aria-hidden="true">+</span>
            </summary>
            <p className="mb-0 mt-3.5 max-w-[640px] pl-10 text-base leading-[1.7] md:pl-[70px] md:text-[17px]" style={muted}>{b.a}</p>
          </details>
        ))}
      </div>
    </>
  );
}

/** "Good to know": common questions. */
function Know({ c }: { c: Record<string, unknown> }) {
  const faqs = items<{ q?: string; a?: string }>(c);
  return (
    <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-14">
      <h2 className="an-big an-rv mb-6 mt-0 text-[clamp(38px,6.4vw,72px)] leading-[1.02] md:mb-0"><Italic title={text(c, "title", "Good to know")} /></h2>
      <div className="flex flex-col gap-3">
        {faqs.map((f, i) => (
          <details key={i} open={i === 0} className="rounded-[22px] border px-5 md:px-6" style={cardStyle}>
            <summary className="flex min-h-[68px] cursor-pointer items-center justify-between gap-3 text-base font-semibold md:min-h-[76px] md:text-[19px]">
              <span>{f.q}</span>
              <span className="sh-plus flex size-9 flex-none items-center justify-center rounded-full text-[22px]" aria-hidden="true">+</span>
            </summary>
            <p className="m-0 max-w-[620px] pb-5 text-base leading-[1.65] md:pb-[22px] md:text-[17px]" style={muted}>{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Visit({ c, site }: { c: Record<string, unknown>; site: PublishedSite }) {
  const { phone, email, address, hours } = site.contact;
  const rows = [["Address", address], ["Service times", hours], ["Phone", phone], ["Email", email]].filter(([, v]) => v);
  const directions = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;

  return (
    <div className="grid items-center gap-7 md:grid-cols-2 md:gap-12">
      <MapBox address={address} className="order-2 rounded-[28px] md:order-1 md:rounded-[36px]" height="clamp(260px, 40vw, 480px)" />
      <div className="order-1 flex flex-col gap-[18px] md:order-2">
        <h2 className="an-big an-rv m-0 text-[clamp(44px,7vw,80px)] leading-none"><Italic title={text(c, "title", "Come and see.")} /></h2>
        <div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={lineBorder}>
              <span style={muted}>{label}</span>
              <strong className="text-right">{value}</strong>
            </div>
          ))}
        </div>
        {directions && <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel="Get directions" fallbackHref={directions} className="min-h-[54px] self-start rounded-full px-[26px] font-bold" filled={accentBg} />}
      </div>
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
