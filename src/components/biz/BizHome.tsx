"use client";

import { useEffect, useRef, useState } from "react";
import { Editable } from "@/components/sites/SectionEdit";
import type { SiteSection } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { btn, cardClass, Icon, Img, MODES, QUICK_ICONS, naira, newTab, radius, serif, Stars, Title, useBiz, waLink } from "./kit";

/**
 * A business website's home: the hero, a strip of trust, then the sections the owner switched on,
 * in their order. Each look lays them out its own way.
 */

const WRAP = "mx-auto w-full max-w-6xl px-5 @3xl:px-8";

export function BizHome() {
  const { on, look, compact, kind } = useBiz();
  const plain: SiteSection[] = on.filter((k) => k !== "highlights" && k !== "cta");
  return (
    <main>
      <Editable k="top" fixed>
        {kind === "portfolio" ? <PortfolioHero /> : <Hero />}
      </Editable>
      {kind === "portfolio" ? <SkillsStrip /> : <TrustStrip />}
      {on.map((key) => {
        const band = key === "highlights" || key === "cta";
        // Every other section on a soft background, so the page has a rhythm.
        const soft = !band && plain.indexOf(key) % 2 === 1;
        return (
          <Editable key={key} k={key}>
          <section id={key} className={cn("scroll-mt-20", band ? "" : compact ? "py-14" : "py-[calc(var(--bz-sec)*0.67)] @3xl:py-[var(--bz-sec)]", soft && "bg-[var(--bz-soft)]", look === "bold" && !band && "border-t border-[var(--bz-line)]")}>
            <Reveal>
              <Section k={key} index={plain.indexOf(key)} />
            </Reveal>
          </section>
          </Editable>
        );
      })}
    </main>
  );
}

/** Sections rise in as they scroll into view (not for people who turn motion off). */
function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none", seen ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100")}>
      {children}
    </div>
  );
}

/* ----------------------------------- hero ----------------------------------- */

function useHeroFacts() {
  const { shop, rating, site } = useBiz();
  const a = shop?.artisan;
  return {
    trade: a?.trade?.name ?? shop?.categories?.[0]?.name ?? null,
    years: a?.yearsExperience ?? null,
    rating,
    verified: site.shop.isVerified,
    photo: null as string | null,
  };
}

function heroPhoto(ctx: ReturnType<typeof useBiz>): string | null {
  const { c, shop } = ctx;
  return c.heroPhotoUrl ?? c.galleryPhotos?.[0]?.url ?? shop?.portfolio?.[0]?.photos[0]?.url ?? shop?.photos?.find((p) => p.isCover)?.url ?? shop?.photos?.[0]?.url ?? null;
}

function Hero() {
  const ctx = useBiz();
  const { look, c, name, place, book, whatsapp, anchor, on } = ctx;
  const facts = useHeroFacts();
  const photo = heroPhoto(ctx);
  const headline = c.headline?.trim() || name;
  const intro = c.about?.trim().split("\n")[0]?.slice(0, 200) ?? null;
  const tradeLine = [facts.trade, place ? `in ${place}` : null].filter(Boolean).join(" ");
  const quick = ctx.quick;
  const second = on.includes("portfolio") || on.includes("gallery")
    ? { href: anchor(on.includes("portfolio") ? "portfolio" : "gallery"), label: "See our work", icon: null }
    : quick
      ? { href: quick.href, label: quick.label, icon: QUICK_ICONS[quick.icon] }
      : null;

  if (look === "bold") {
    return (
      <div id="top" className="relative isolate flex min-h-[560px] items-end overflow-hidden @3xl:min-h-[720px]">
        {photo ? <Img src={photo} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" /> : null}
        <span className={cn("absolute inset-0 -z-10", photo ? "bg-gradient-to-t from-black via-black/55 to-black/20" : "bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--bz-accent)_45%,transparent),transparent_60%)]")} aria-hidden />
        <div className={cn(WRAP, "w-full pb-12 pt-28 @3xl:pb-20")}>
          {tradeLine ? <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/75 @3xl:text-xs">{tradeLine}</p> : null}
          <h1 className="mt-4 max-w-5xl break-words text-[44px] font-black uppercase leading-[0.88] tracking-[-0.04em] text-white @2xl:text-[72px] @5xl:text-[104px]">{headline}</h1>
          {intro ? <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/75">{intro}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={book.href} {...newTab} className={btn(look, "solid", "lg")}>
              <Icon name={book.icon} className="h-5 w-5" />
              {book.label}
            </a>
            {second ? (
              <a href={second.href} {...(second.icon ? newTab : {})} className={btn(look, "ghost", "lg")}>
                {second.icon ? <Icon name={second.icon} className="h-5 w-5" /> : null}
                {second.label}
              </a>
            ) : null}
          </div>
          <div className="mt-12 grid max-w-3xl grid-cols-3 border-t border-white/20 pt-6 text-white">
            <Stat value={facts.rating ? facts.rating.average.toFixed(1) : "New"} label={facts.rating ? `${facts.rating.count} review${facts.rating.count === 1 ? "" : "s"}` : "on Rezlify"} />
            <Stat value={facts.years ? `${facts.years}+` : facts.verified ? "✓" : "—"} label={facts.years ? "years doing this" : facts.verified ? "Verified" : "Checked by Rezlify"} />
            <Stat value="100%" label="payment protected" />
          </div>
        </div>
      </div>
    );
  }

  if (look === "friendly") {
    return (
      <div id="top" className="relative overflow-hidden">
        <span className="absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_16%,transparent)] blur-2xl" aria-hidden />
        <span className="absolute -bottom-40 -left-24 h-[360px] w-[360px] rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_10%,transparent)] blur-2xl" aria-hidden />
        <div className={cn(WRAP, "relative grid items-center gap-12 py-14 @3xl:py-20", photo && "@5xl:grid-cols-[1.05fr_1fr]")}>
          <div className={cn(!photo && "mx-auto max-w-3xl text-center")}>
            {tradeLine ? (
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--bz-card)] px-4 py-2 text-[13px] font-semibold text-[var(--bz-ink)] shadow-[0_6px_20px_-12px_rgb(80_50_20/0.4)]">
                <span className="h-2 w-2 rounded-full bg-[var(--bz-accent)]" />
                {tradeLine}
              </p>
            ) : null}
            <h1 className={cn(serif, "mt-6 break-words text-[46px] leading-[1.02] text-[var(--bz-ink)] @3xl:text-[72px]")}>{headline}</h1>
            {intro ? <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-[var(--bz-muted)]">{intro}</p> : null}
            <div className={cn("mt-8 flex flex-wrap gap-3", !photo && "justify-center")}>
              <a href={book.href} {...newTab} className={btn(look, "solid", "lg")}>
                <Icon name={book.icon} className="h-5 w-5" />
                {book.label}
              </a>
              {second ? (
                <a href={second.href} {...(second.icon ? newTab : {})} className={btn(look, "ghost", "lg")}>
                  {second.icon ? <Icon name={second.icon} className="h-5 w-5" /> : null}
                  {second.label}
                </a>
              ) : null}
            </div>
            <LovedBy className={cn("mt-9", !photo && "justify-center")} />
          </div>
          {photo ? (
            <div className="relative mx-auto w-full max-w-[520px]">
              <span className="absolute inset-4 -rotate-6 rounded-[calc(var(--bz-r-lg)*1.33)] bg-[var(--bz-accent)] opacity-90" aria-hidden />
              <Img src={photo} alt="" className="relative aspect-[4/5] w-full rounded-[calc(var(--bz-r-lg)*1.33)] object-cover shadow-[0_30px_60px_-30px_rgb(80_50_20/0.6)]" />
              {facts.rating ? (
                <span className="absolute -left-3 top-8 flex items-center gap-2 rounded-[var(--bz-r-md)] bg-white px-4 py-3 shadow-xl @3xl:-left-8">
                  <Icon name="star" className="h-5 w-5 text-[#F5A524]" fill />
                  <span className="text-[15px] font-bold text-[#2B2320]">{facts.rating.average.toFixed(1)}</span>
                  <span className="text-xs text-[#7A6A61]">{facts.rating.count} reviews</span>
                </span>
              ) : null}
              <span className="absolute -right-2 bottom-10 flex items-center gap-2 rounded-[var(--bz-r-md)] bg-white px-4 py-3 text-[13px] font-semibold text-[#2B2320] shadow-xl @3xl:-right-6">
                <Icon name="shield" className="h-5 w-5 text-[var(--accent-text)]" />
                Pay safely on Rezlify
              </span>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // Professional
  return (
    <div id="top" className="relative overflow-hidden border-b border-[var(--bz-line)] bg-[linear-gradient(180deg,var(--bz-soft),var(--bz-bg))]">
      <div className={cn(WRAP, "grid items-center gap-12 py-14 @3xl:py-20", "@5xl:grid-cols-[1.1fr_1fr]")}>
        <div>
          <p className="inline-flex flex-wrap items-center gap-2 text-[13px] font-semibold text-[var(--bz-ink)]">
            {facts.verified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_12%,transparent)] px-3 py-1 text-[var(--accent-text)]">
                <Icon name="shield" className="h-4 w-4" />
                Verified on Rezlify
              </span>
            ) : null}
            {tradeLine ? <span className="text-[var(--bz-muted)]">{tradeLine}</span> : null}
          </p>
          <h1 className="mt-5 break-words text-[40px] font-bold leading-[1.05] tracking-[-0.035em] text-[var(--bz-ink)] @3xl:text-[60px]">{headline}</h1>
          {intro ? <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-[var(--bz-muted)]">{intro}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={book.href} {...newTab} className={btn(look, "solid", "lg")}>
              <Icon name={book.icon} className="h-5 w-5" />
              {book.label}
            </a>
            {second ? (
              <a href={second.href} {...(second.icon ? newTab : {})} className={btn(look, "ghost", "lg")}>
                {second.icon ? <Icon name={second.icon} className="h-5 w-5" /> : null}
                {second.label}
              </a>
            ) : null}
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[var(--bz-muted)]">
            {facts.rating ? (
              <span className="inline-flex items-center gap-2">
                <Stars value={facts.rating.average} />
                <span>
                  <b className="text-[var(--bz-ink)]">{facts.rating.average.toFixed(1)}</b> from {facts.rating.count} review{facts.rating.count === 1 ? "" : "s"}
                </span>
              </span>
            ) : null}
            {facts.years ? (
              <span>
                <b className="text-[var(--bz-ink)]">{facts.years}+</b> years of experience
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Icon name="check" className="h-4 w-4 text-[var(--accent-text)]" />
              Payment held safely
            </span>
          </div>
        </div>
        <div className="relative">
          {photo ? <Img src={photo} alt="" className="aspect-[5/4] w-full rounded-[var(--bz-r-lg)] object-cover shadow-[0_30px_60px_-30px_rgb(15_23_42/0.45)] @5xl:aspect-[4/5]" /> : null}
          <BookingCard className={cn(photo ? "relative -mt-20 mx-4 @3xl:absolute @3xl:-bottom-8 @3xl:-left-10 @3xl:mx-0 @3xl:mt-0 @3xl:w-[320px]" : "")} />
        </div>
      </div>
    </div>
  );
}

/** Where a project opens: its page on this site, if there is one. */
function useProjectLink() {
  const { workHref } = useBiz();
  return (id: number) => (workHref ? workHref.replace("{id}", String(id)) : null);
}

/** A portfolio's top: work first. */
function PortfolioHero() {
  const ctx = useBiz();
  const { variant, c, name, place, book, anchor, on, shop, framed } = ctx;
  const facts = useHeroFacts();
  const projects = shop?.portfolio ?? [];
  const link = useProjectLink();
  const headline = c.headline?.trim() || name;
  const intro = c.about?.trim().split("\n")[0]?.slice(0, 220) ?? null;
  const work = on.includes("portfolio") ? anchor("portfolio") : on.includes("gallery") ? anchor("gallery") : null;
  const cover = projects[0]?.photos[0]?.url ?? heroPhoto(ctx);
  const kicker = [facts.trade, place].filter(Boolean).join(" · ");
  const buttons = (light = false) => (
    <div className="flex flex-wrap gap-3">
      <a href={book.href} {...newTab} className={btn(ctx.look, "solid", "lg")}>
        <Icon name={book.icon} className="h-5 w-5" />
        {book.label}
      </a>
      {work ? (
        <a href={work} className={cn(btn(ctx.look, light ? "ghost" : "ghost", "lg"))}>
          See the work
          <Icon name="arrow" className="h-4 w-4" />
        </a>
      ) : null}
    </div>
  );

  if (variant === "showcase") {
    return (
      <div id="top" className="relative isolate flex min-h-[620px] items-end overflow-hidden @3xl:min-h-[780px]">
        {cover ? <Img src={cover} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" /> : null}
        <span className={cn("absolute inset-0 -z-10", cover ? "bg-gradient-to-t from-black via-black/40 to-black/10" : "bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--bz-accent)_40%,transparent),transparent_65%)]")} aria-hidden />
        <div className={cn(WRAP, "w-full pb-14 pt-32 text-center @3xl:pb-20")}>
          {kicker ? <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-white/70">{kicker}</p> : null}
          <h1 className="mx-auto mt-5 max-w-5xl break-words text-[44px] font-black uppercase leading-[0.88] tracking-[-0.04em] text-white @2xl:text-[76px] @5xl:text-[112px]">{headline}</h1>
          {intro ? <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-white/75">{intro}</p> : null}
          <div className="mt-9 flex justify-center">{buttons(true)}</div>
          {projects.length ? <p className="mt-14 font-mono text-[11px] uppercase tracking-[0.3em] text-white/50">{projects.length} project{projects.length === 1 ? "" : "s"} below ↓</p> : null}
        </div>
      </div>
    );
  }

  if (variant === "editorial") {
    const portrait = shop?.profilePhotoUrl ?? heroPhoto(ctx);
    return (
      <div id="top" className={cn(WRAP, "grid items-center gap-12 py-14 @3xl:py-24", portrait && "@5xl:grid-cols-[1.25fr_1fr] @5xl:gap-20")}>
        <div>
          {kicker ? <p className={cn(serif, "text-[19px] italic text-[var(--accent-text)]")}>{kicker}</p> : null}
          <h1 className={cn(serif, "mt-4 break-words text-[50px] leading-[1] text-[var(--bz-ink)] @3xl:text-[84px]")}>{headline}</h1>
          {intro ? <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-[var(--bz-muted)]">{intro}</p> : null}
          <div className="mt-9">{buttons()}</div>
          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-[var(--bz-line)] pt-6">
            {projects.length ? <Fact value={String(projects.length)} label={`project${projects.length === 1 ? "" : "s"} shown`} /> : null}
            {facts.years ? <Fact value={`${facts.years}+`} label="years of practice" /> : null}
            {facts.rating ? <Fact value={facts.rating.average.toFixed(1)} label={`from ${facts.rating.count} review${facts.rating.count === 1 ? "" : "s"}`} /> : null}
          </div>
        </div>
        {portrait ? (
          <div className="relative mx-auto w-full max-w-[440px]">
            <Img src={portrait} alt="" className="aspect-[3/4] w-full rounded-t-[999px] object-cover" />
            <span className={cn(serif, "absolute -bottom-5 -left-4 rounded-full bg-[var(--bz-accent)] px-5 py-2.5 text-lg italic text-[var(--accent-ink)] shadow-lg")}>{name}</span>
          </div>
        ) : null}
      </div>
    );
  }

  // Studio
  return (
    <div id="top" className="border-b border-[var(--bz-line)]">
      <div className={cn(WRAP, "py-16 @3xl:py-24")}>
        <p className="inline-flex flex-wrap items-center gap-2.5 text-sm font-medium text-[var(--bz-muted)]">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--bz-line)] px-3 py-1 text-[var(--bz-ink)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
            </span>
            Available for new projects
          </span>
          {kicker}
        </p>
        <h1 className="mt-7 max-w-5xl break-words text-[46px] font-semibold leading-[0.98] tracking-[-0.05em] text-[var(--bz-ink)] @3xl:text-[88px]">{headline}</h1>
        <div className="mt-10 grid items-end gap-8 @5xl:grid-cols-[1fr_auto]">
          {intro ? <p className="max-w-xl text-[18px] leading-relaxed text-[var(--bz-muted)]">{intro}</p> : <span />}
          {buttons()}
        </div>
      </div>
      {projects.length ? (
        <div className={cn(WRAP, "grid grid-cols-2 gap-3 pb-16 @3xl:grid-cols-3 @3xl:gap-5")}>
          {projects.slice(0, 3).map((p, i) => {
            const href = link(p.id);
            const img = <Img src={p.photos[0]?.url} alt={p.title} className="aspect-[4/3] w-full rounded-[var(--bz-r-md)] object-cover transition-transform duration-700 group-hover:scale-[1.03]" />;
            return href ? (
              <a key={p.id} href={href} {...(framed ? newTab : {})} className={cn("group block overflow-hidden rounded-[var(--bz-r-md)]", i === 2 && "hidden @3xl:block")}>
                {img}
              </a>
            ) : (
              <div key={p.id} className={cn("overflow-hidden rounded-[var(--bz-r-md)]", i === 2 && "hidden @3xl:block")}>
                {img}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className={cn(serif, "text-4xl text-[var(--bz-ink)]")}>{value}</p>
      <p className="mt-1 text-sm text-[var(--bz-muted)]">{label}</p>
    </div>
  );
}

/** A portfolio's moving line: what they do, how they work, and that payment is protected. */
function SkillsStrip() {
  const { variant, shop, c } = useBiz();
  const a = shop?.artisan;
  const words = [
    ...([a?.trade, ...(a?.extraTrades ?? [])].filter(Boolean) as { name: string }[]).map((t) => t.name),
    ...c.offerings.slice(0, 4).map((o) => o.title),
    ...(a?.modes ?? []).map((m) => MODES[m]).filter(Boolean),
    "Payment protected by Rezlify",
  ].filter((w, i, all) => w && all.indexOf(w) === i) as string[];
  if (words.length < 2) return null;
  const item =
    variant === "showcase"
      ? "text-[13px] font-bold uppercase tracking-[0.24em]"
      : variant === "editorial"
        ? cn(serif, "text-[26px] italic")
        : "text-[22px] font-semibold tracking-[-0.02em]";
  return (
    <div className={cn("overflow-hidden py-5", variant === "showcase" ? "bg-[var(--bz-accent)] text-[var(--accent-ink)]" : "border-b border-[var(--bz-line)] text-[var(--bz-ink)]")}>
      <div className="flex w-max animate-[bz-marquee_45s_linear_infinite] items-center gap-10 whitespace-nowrap motion-reduce:animate-none">
        {[...words, ...words, ...words].map((w, i) => (
          <span key={i} className="inline-flex items-center gap-10">
            <span className={item}>{w}</span>
            <span className={cn(variant === "showcase" ? "opacity-70" : "text-[var(--accent-text)]")}>✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="pr-4">
      <p className="text-3xl font-black tracking-tight @3xl:text-5xl">{value}</p>
      <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-white/60">{label}</p>
    </div>
  );
}

/** "Book in a few taps": what they can book, straight to booking on Rezlify. */
function BookingCard({ className }: { className?: string }) {
  const { c, shop, book, look } = useBiz();
  const a = shop?.artisan;
  const items = c.offerings.length
    ? c.offerings.slice(0, 3).map((o) => ({ title: o.title, price: o.price !== null ? `${o.from ? "From " : ""}${naira(o.price)}` : null }))
    : ([a?.trade, ...(a?.extraTrades ?? [])].filter(Boolean) as { name: string }[]).slice(0, 3).map((t) => ({ title: t.name, price: null }));
  return (
    <div className={cn(cardClass(look), "p-5 shadow-[0_24px_50px_-24px_rgb(15_23_42/0.35)]", className)}>
      <p className="flex items-center gap-2 text-sm font-bold text-[var(--bz-ink)]">
        <Icon name="calendar" className="h-[18px] w-[18px] text-[var(--accent-text)]" />
        Book in a few taps
      </p>
      {items.length ? (
        <ul className="mt-3 divide-y divide-[var(--bz-line)]">
          {items.map((it) => (
            <li key={it.title}>
              <a href={book.href} {...newTab} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate font-medium text-[var(--bz-ink)]">{it.title}</span>
                <span className="flex shrink-0 items-center gap-1.5 text-[var(--bz-muted)]">
                  {it.price}
                  <Icon name="right" className="h-4 w-4" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <a href={book.href} {...newTab} className={cn(btn(look, "solid"), "mt-3 w-full")}>
        {book.label}
      </a>
      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--bz-muted)]">
        <Icon name="shield" className="h-3.5 w-3.5" />
        Your money is held by Rezlify until the job is done
      </p>
    </div>
  );
}

/** Faces from the testimonials, and how many people are happy. */
function LovedBy({ className }: { className?: string }) {
  const { c, rating } = useBiz();
  const faces = c.testimonials.filter((t) => t.photoUrl).slice(0, 4);
  const count = rating?.count ?? c.testimonials.length;
  if (!count) return null;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {faces.length ? (
        <span className="flex -space-x-3">
          {faces.map((t) => (
            <Img key={t.name} src={t.photoUrl} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-[var(--bz-bg)]" />
          ))}
        </span>
      ) : null}
      <span className="text-sm text-[var(--bz-muted)]">
        {rating ? (
          <>
            <b className="text-[var(--bz-ink)]">★ {rating.average.toFixed(1)}</b> from {rating.count} happy customer{rating.count === 1 ? "" : "s"}
          </>
        ) : (
          <>Loved by our customers</>
        )}
      </span>
    </div>
  );
}

/** Why people can trust them, in one line under the hero. */
function TrustStrip() {
  const { look, shop, site, place } = useBiz();
  const a = shop?.artisan;
  const items = [
    site.shop.isVerified ? { icon: "shield" as const, text: "Identity verified by Rezlify" } : null,
    site.shop.isBusinessVerified ? { icon: "check" as const, text: "Registered business (CAC)" } : null,
    ...(a?.modes ?? []).slice(0, 2).map((m) => (MODES[m] ? { icon: m === "home" ? ("home" as const) : ("pin" as const), text: m === "home" && a?.travelKm ? `Comes to you, up to ${a.travelKm} km` : MODES[m] } : null)),
    { icon: "bolt" as const, text: "Pay through Rezlify, money held safely" },
    !a?.modes?.length && place ? { icon: "pin" as const, text: place } : null,
  ].filter(Boolean) as { icon: "shield" | "check" | "home" | "pin" | "bolt"; text: string }[];
  if (look === "bold") {
    return (
      <div className="overflow-hidden border-y border-[var(--bz-line)] bg-[var(--bz-accent)] py-3 text-[var(--accent-ink)]">
        <div className="flex w-max animate-[bz-marquee_40s_linear_infinite] gap-10 whitespace-nowrap motion-reduce:animate-none">
          {[...items, ...items, ...items].map((it, i) => (
            <span key={i} className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.2em]">
              <Icon name="sparkle" className="h-3.5 w-3.5" fill />
              {it.text}
            </span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={cn(look === "friendly" ? "py-6" : "border-b border-[var(--bz-line)] bg-[var(--bz-bg)] py-5")}>
      <ul className={cn(WRAP, "grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-4")}>
        {items.slice(0, 4).map((it) => (
          <li key={it.text} className={cn("flex items-center gap-3 text-sm font-medium text-[var(--bz-ink)]", look === "friendly" && "rounded-[var(--bz-r-md)] bg-[var(--bz-card)] px-4 py-3 shadow-[0_8px_24px_-18px_rgb(80_50_20/0.45)]")}>
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center text-[var(--accent-text)]", look === "friendly" ? "rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_14%,transparent)]" : "rounded-[var(--bz-r-sm)] bg-[color-mix(in_srgb,var(--bz-accent)_10%,transparent)]")}>
              <Icon name={it.icon} className="h-[18px] w-[18px]" />
            </span>
            {it.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------- sections -------------------------------- */

function Section({ k, index }: { k: SiteSection; index: number }) {
  switch (k) {
    case "about":
      return <About index={index} />;
    case "highlights":
      return <Highlights />;
    case "services":
      return <Services index={index} />;
    case "offerings":
      return <Prices index={index} />;
    case "packages":
      return <Packages index={index} />;
    case "portfolio":
      return <Portfolio index={index} />;
    case "gallery":
      return <Gallery index={index} />;
    case "products":
      return <Products index={index} />;
    case "lawyer":
      return <Lawyer index={index} />;
    case "testimonials":
      return <Testimonials index={index} />;
    case "reviews":
      return <Reviews index={index} />;
    case "faq":
      return <Faq index={index} />;
    case "cta":
      return <Cta />;
    case "contact":
      return <Contact index={index} />;
    default:
      return null;
  }
}

function About({ index }: { index: number }) {
  const ctx = useBiz();
  const { c, look, shop } = ctx;
  const photo = c.galleryPhotos?.[1]?.url ?? c.galleryPhotos?.[0]?.url ?? shop?.photos?.find((p) => p.isStorefront)?.url ?? null;
  const owner = shop?.profilePhotoUrl ?? null;
  return (
    <div className={cn(WRAP, "grid gap-12", photo && "@5xl:grid-cols-2 @5xl:items-center @5xl:gap-20")}>
      {photo ? (
        <div className="relative">
          <Img src={photo} alt="" className={cn("aspect-[4/3] w-full object-cover", radius(look, "lg"))} />
          {owner ? <Img src={owner} alt="" className="absolute -bottom-6 right-6 h-24 w-24 rounded-full border-4 border-[var(--bz-bg)] object-cover shadow-lg" /> : null}
        </div>
      ) : null}
      <div>
        <Title kicker="About us" title={look === "friendly" ? "A little about us" : look === "bold" ? "The story" : "Who we are"} index={index} />
        <p className="-mt-3 whitespace-pre-line break-words text-[17px] leading-relaxed text-[var(--bz-muted)]">{c.about}</p>
        {shop?.artisan?.yearsExperience || shop?.businessSince ? (
          <p className="mt-6 text-sm font-semibold text-[var(--bz-ink)]">
            {[shop?.artisan?.yearsExperience ? `${shop.artisan.yearsExperience}+ years of experience` : null, shop?.businessSince ? `In business since ${shop.businessSince.slice(0, 4)}` : null].filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Highlights() {
  const { c, look } = useBiz();
  return (
    <div className={cn("py-14 @3xl:py-16", look === "bold" ? "bg-[var(--bz-accent)] text-[var(--accent-ink)]" : look === "friendly" ? "bg-[var(--bz-accent)] text-[var(--accent-ink)]" : "bg-[var(--bz-footer)] text-[var(--bz-footer-ink)]")}>
      <div className={cn(WRAP, "grid grid-cols-2 gap-8", c.highlights.length >= 4 ? "@5xl:grid-cols-4" : "@3xl:grid-cols-3")}>
        {c.highlights.map((h) => (
          <div key={`${h.value}${h.label}`}>
            <p className={cn("tracking-[-0.04em]", look === "friendly" ? cn(serif, "text-5xl @3xl:text-6xl") : "text-4xl font-black @3xl:text-6xl")}>{h.value}</p>
            <p className="mt-2 text-sm font-medium opacity-80">{h.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** What they do (their trades), with how they work and how booking works. */
function Services({ index }: { index: number }) {
  const { shop, look, book } = useBiz();
  const a = shop?.artisan;
  const trades = [a?.trade, ...(a?.extraTrades ?? [])].filter(Boolean) as { name: string }[];
  const steps = [
    ["Tell us what you need", "Book on Rezlify or chat first. Share photos and when you need it."],
    ["Agree the price", "You get a clear quote and pay through Rezlify. The money is held safely."],
    ["Job done, then we're paid", "Once you're happy, the money is released. Problem? Rezlify steps in."],
  ];
  return (
    <div className={WRAP}>
      <Title kicker="Services" title={look === "bold" ? "What we do" : look === "friendly" ? "How we can help" : "Our services"} index={index} />
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {trades.map((t, i) => (
          <a key={t.name} href={book.href} {...newTab} className={cn(cardClass(look), "group relative flex flex-col overflow-hidden p-7 transition hover:-translate-y-0.5")}>
            {look === "bold" ? (
              <span className="font-mono text-xs text-[var(--accent-text)]">{String(i + 1).padStart(2, "0")}</span>
            ) : (
              <span className={cn("flex h-12 w-12 items-center justify-center text-[var(--accent-text)]", look === "friendly" ? "rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_14%,transparent)]" : "rounded-[var(--bz-r-sm)] bg-[color-mix(in_srgb,var(--bz-accent)_10%,transparent)]")}>
                <Icon name="sparkle" className="h-6 w-6" />
              </span>
            )}
            <p className={cn("mt-6 text-[var(--bz-ink)]", look === "bold" ? "text-2xl font-black uppercase tracking-tight" : look === "friendly" ? cn(serif, "text-[26px]") : "text-xl font-bold")}>{t.name}</p>
            <p className="mt-2 text-sm text-[var(--bz-muted)]">{(a?.modes ?? []).map((m) => MODES[m] ?? m).join(" · ") || "Book on Rezlify"}</p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
              Book this
              <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </a>
        ))}
      </div>
      {(shop?.awards ?? []).length || shop?.ranking?.stars ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {shop?.ranking?.stars ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bz-card)] px-3 py-1.5 text-xs font-semibold text-[var(--bz-ink)] ring-1 ring-[var(--bz-line)]">
              <Icon name="star" className="h-3.5 w-3.5 text-[#F5A524]" fill />
              {shop.ranking.stars} stars from jobs on Rezlify
            </span>
          ) : null}
          {(shop?.awards ?? []).slice(0, 4).map((w) => (
            <span key={`${w.title}${w.period}`} className="rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_12%,transparent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-text)]">
              🏆 {w.title} · {w.period}
            </span>
          ))}
        </div>
      ) : null}
      <div className="mt-14">
        <p className={cn("text-[12px] font-bold uppercase tracking-[0.18em] text-[var(--bz-muted)]", look === "bold" && "font-mono")}>How booking works</p>
        <ol className="mt-5 grid grid-cols-1 gap-4 @3xl:grid-cols-3">
          {steps.map(([t, d], i) => (
            <li key={t} className={cn("relative", look === "bold" ? "border-t-2 border-[var(--bz-accent)] pt-5" : cn(cardClass(look), "p-6"))}>
              <span className={cn("flex h-9 w-9 items-center justify-center text-sm font-bold", look === "bold" ? "text-3xl font-black text-[var(--accent-text)]" : "rounded-full bg-[var(--bz-accent)] text-[var(--accent-ink)]")}>{i + 1}</span>
              <p className={cn("mt-4 font-bold text-[var(--bz-ink)]", look === "bold" && "uppercase")}>{t}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--bz-muted)]">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Their own price list (offerings). */
function Prices({ index }: { index: number }) {
  const { c, look, book } = useBiz();
  if (look === "friendly") {
    return (
      <div className={WRAP}>
        <Title kicker="Prices" title="What it costs" intro="Clear prices, no surprises. Pay safely through Rezlify." index={index} />
        <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {c.offerings.map((o) => (
            <div key={o.title} className={cn(cardClass(look), "flex flex-col p-7")}>
              <p className={cn(serif, "text-[26px] text-[var(--bz-ink)]")}>{o.title}</p>
              {o.description ? <p className="mt-2 flex-1 break-words text-[15px] leading-relaxed text-[var(--bz-muted)]">{o.description}</p> : <span className="flex-1" />}
              <div className="mt-6 flex items-center justify-between gap-3">
                {o.price !== null ? (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_14%,transparent)] px-4 py-1.5 text-[15px] font-bold text-[var(--accent-text)]">
                    {o.from ? "From " : ""}
                    {naira(o.price)}
                  </span>
                ) : (
                  <span className="text-sm text-[var(--bz-muted)]">Ask for a price</span>
                )}
                <a href={book.href} {...newTab} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bz-accent)] text-[var(--accent-ink)]" aria-label={`Book ${o.title}`}>
                  <Icon name="arrow" className="h-4 w-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={WRAP}>
      <Title kicker="Prices" title={look === "bold" ? "The menu" : "Services and prices"} intro={look === "bold" ? null : "Clear prices up front. Pay safely through Rezlify."} index={index} />
      <ul className={cn(look === "bold" ? "border-t border-[var(--bz-line)]" : cn(cardClass(look), "divide-y divide-[var(--bz-line)] overflow-hidden"))}>
        {c.offerings.map((o) => (
          <li key={o.title} className={cn(look === "bold" ? "border-b border-[var(--bz-line)] py-6" : "p-5 @3xl:p-6")}>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0 flex-1">
                <p className={cn("text-[var(--bz-ink)]", look === "bold" ? "text-2xl font-black uppercase tracking-tight @3xl:text-3xl" : "text-[17px] font-semibold")}>{o.title}</p>
                {o.description ? <p className="mt-1.5 max-w-2xl break-words text-[15px] leading-relaxed text-[var(--bz-muted)]">{o.description}</p> : null}
              </div>
              <div className="flex items-center gap-4">
                {o.price !== null ? (
                  <p className="text-right">
                    {o.from ? <span className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--bz-muted)]">From</span> : null}
                    <span className={cn("font-bold text-[var(--bz-ink)]", look === "bold" ? "text-3xl font-black text-[var(--accent-text)]" : "text-xl")}>{naira(o.price)}</span>
                  </p>
                ) : null}
                <a href={book.href} {...newTab} className={cn(btn(look, look === "bold" ? "solid" : "ghost"), "h-10 px-4")}>
                  Book
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Packages({ index }: { index: number }) {
  const { shop, look, shopUrl } = useBiz();
  return (
    <div className={WRAP}>
      <Title kicker="Packages" title="Fixed-price packages" intro="Pick one and order on Rezlify. You only pay when it's delivered." index={index} />
      <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {(shop?.packages ?? []).map((p, i) => (
          <div key={p.id} className={cn(cardClass(look), "relative flex flex-col p-7", i === 0 && "ring-2 ring-[var(--bz-accent)]")}>
            {i === 0 ? <span className={cn("absolute -top-3 left-6 bg-[var(--bz-accent)] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[var(--accent-ink)]", look === "bold" ? "rounded-[var(--bz-r-md)]" : "rounded-full")}>Most popular</span> : null}
            <p className={cn("text-[var(--bz-ink)]", look === "friendly" ? cn(serif, "text-2xl") : look === "bold" ? "text-xl font-black uppercase" : "text-lg font-bold")}>{p.title}</p>
            <p className="mt-3 text-4xl font-extrabold tracking-tight text-[var(--bz-ink)]">{naira(p.price)}</p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--bz-muted)]">{p.description}</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-[var(--bz-ink)]">
              {p.includes.slice(0, 6).map((inc) => (
                <li key={inc} className="flex gap-2.5">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                  {inc}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-[var(--bz-muted)]">
              Ready in {p.deliveryDays} day{p.deliveryDays === 1 ? "" : "s"} · {p.revisions} round{p.revisions === 1 ? "" : "s"} of changes
            </p>
            <a href={`${shopUrl}#packages`} {...newTab} className={cn(btn(look, i === 0 ? "solid" : "ghost"), "mt-5 w-full")}>
              Order on Rezlify
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

function monthLabel(ym: string | null): string | null {
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return null;
  return new Date(y, m - 1, 1).toLocaleDateString("en-NG", { month: "short", year: "numeric" });
}

function Portfolio({ index }: { index: number }) {
  const { shop, look, workHref, framed, kind } = useBiz();
  const projects = shop?.portfolio ?? [];
  const href = (id: number) => (workHref ? workHref.replace("{id}", String(id)) : null);
  if (kind === "portfolio" && look === "professional") return <StudioWork index={index} />;
  if (kind === "portfolio" && look === "friendly") return <EditorialWork index={index} />;
  return (
    <div className={WRAP}>
      <Title kicker={kind === "portfolio" ? "Portfolio" : "Our work"} title={kind === "portfolio" ? "Selected work" : look === "bold" ? "Recent work" : look === "friendly" ? "Things we've made" : "Recent projects"} index={index} />
      <div className={cn("grid grid-cols-1 gap-5 @2xl:grid-cols-2", look !== "bold" && "@5xl:grid-cols-3")}>
        {projects.map((p, i) => {
          const link = href(p.id);
          const big = look === "bold" && i === 0;
          const inner = (
            <>
              <span className={cn("relative block overflow-hidden", look !== "bold" && radius(look))}>
                <Img src={p.photos[0]?.url} alt={p.title} className={cn("w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]", big ? "aspect-[16/10]" : look === "bold" ? "aspect-square" : "aspect-[4/3]")} />
                {look === "bold" ? <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" aria-hidden /> : null}
                {p.verified ? (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                    <Icon name="shield" className="h-3 w-3" />
                    Done through Rezlify
                  </span>
                ) : null}
                {look === "bold" ? (
                  <span className="absolute inset-x-0 bottom-0 p-5">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">{[p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ")}</span>
                    <span className="mt-1 block text-2xl font-black uppercase leading-tight text-white">{p.title}</span>
                  </span>
                ) : null}
              </span>
              {look !== "bold" ? (
                <span className="block pt-4">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--bz-muted)]">{[p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ")}</span>
                  <span className={cn("mt-1 block text-[var(--bz-ink)]", look === "friendly" ? cn(serif, "text-2xl") : "text-lg font-bold")}>{p.title}</span>
                  {p.description ? <span className="mt-1 line-clamp-2 block text-sm text-[var(--bz-muted)]">{p.description}</span> : null}
                </span>
              ) : null}
            </>
          );
          const cls = cn("group block", big && "@2xl:col-span-2");
          return link ? (
            <a key={p.id} href={link} {...(framed ? newTab : {})} className={cls}>
              {inner}
            </a>
          ) : (
            <div key={p.id} className={cls}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Studio: numbered, big cards two by two; the first takes the full width. */
function StudioWork({ index }: { index: number }) {
  const { shop, framed } = useBiz();
  const link = useProjectLink();
  const projects = shop?.portfolio ?? [];
  return (
    <div className={WRAP}>
      <Title kicker="Portfolio" title="Selected work" index={index} />
      <div className="grid grid-cols-1 gap-x-6 gap-y-12 @2xl:grid-cols-2">
        {projects.map((p, i) => {
          const href = link(p.id);
          const inner = (
            <>
              <span className="block overflow-hidden rounded-[var(--bz-r-md)] bg-[var(--bz-soft)]">
                <Img src={p.photos[0]?.url} alt={p.title} className={cn("w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]", i === 0 ? "aspect-[4/3] @2xl:aspect-[21/9]" : "aspect-[4/3]")} />
              </span>
              <span className="mt-4 flex items-start justify-between gap-4">
                <span className="min-w-0">
                  <span className="block text-xl font-semibold tracking-tight text-[var(--bz-ink)] @3xl:text-2xl">{p.title}</span>
                  <span className="mt-1 block text-sm text-[var(--bz-muted)]">{[p.trade?.name, monthLabel(p.completedOn), p.verified ? "Done through Rezlify" : null].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="shrink-0 font-mono text-sm text-[var(--bz-muted)]">{String(i + 1).padStart(2, "0")}</span>
              </span>
            </>
          );
          const cls = cn("group block", i === 0 && "@2xl:col-span-2");
          return href ? (
            <a key={p.id} href={href} {...(framed ? newTab : {})} className={cls}>
              {inner}
            </a>
          ) : (
            <div key={p.id} className={cls}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Editorial: one project at a time, photo and story side by side, swapping sides. */
function EditorialWork({ index }: { index: number }) {
  const { shop, framed } = useBiz();
  const link = useProjectLink();
  const projects = shop?.portfolio ?? [];
  return (
    <div className={WRAP}>
      <Title kicker="Portfolio" title="Selected work" index={index} />
      <div className="space-y-16 @3xl:space-y-24">
        {projects.map((p, i) => {
          const href = link(p.id);
          return (
            <article key={p.id} className="grid items-center gap-8 @3xl:grid-cols-2 @3xl:gap-16">
              <Img src={p.photos[0]?.url} alt={p.title} className={cn("aspect-[4/3] w-full rounded-[var(--bz-r-md)] object-cover", i % 2 === 1 && "@3xl:order-2")} />
              <div>
                <p className={cn(serif, "text-[19px] italic text-[var(--accent-text)]")}>{[p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(", ") || `No. ${i + 1}`}</p>
                <h3 className={cn(serif, "mt-2 text-[34px] leading-tight text-[var(--bz-ink)] @3xl:text-[44px]")}>{p.title}</h3>
                {p.description ? <p className="mt-4 line-clamp-4 text-[16px] leading-relaxed text-[var(--bz-muted)]">{p.description}</p> : null}
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  {href ? (
                    <a href={href} {...(framed ? newTab : {})} className="inline-flex items-center gap-2 border-b border-[var(--bz-ink)] pb-0.5 text-sm font-semibold text-[var(--bz-ink)]">
                      Read the story
                      <Icon name="arrow" className="h-4 w-4" />
                    </a>
                  ) : null}
                  {p.verified ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
                      <Icon name="shield" className="h-3.5 w-3.5" />
                      Done through Rezlify
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Gallery({ index }: { index: number }) {
  const { c, look } = useBiz();
  const photos = c.galleryPhotos ?? [];
  return (
    <div className={WRAP}>
      <Title kicker="Gallery" title={look === "friendly" ? "Snapshots" : look === "bold" ? "In pictures" : "A look at our work"} index={index} />
      <div className={cn("columns-2 @3xl:columns-3", look === "bold" ? "gap-2" : "gap-4")}>
        {photos.map((p, i) => (
          <span key={p.id} className={cn("group block break-inside-avoid overflow-hidden", look === "bold" ? "mb-2" : cn("mb-4", radius(look)))}>
            <Img src={p.url} alt="" className={cn("w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]", i % 3 === 0 ? "aspect-[3/4]" : i % 3 === 1 ? "aspect-square" : "aspect-[4/3]")} />
          </span>
        ))}
      </div>
    </div>
  );
}

function Products({ index }: { index: number }) {
  const { page, look, rezlify, shopUrl } = useBiz();
  const items = (page?.listings ?? []).slice(0, 8);
  return (
    <div className={WRAP}>
      <Title
        kicker="Shop"
        title="Products"
        index={index}
        action={
          (page?.total ?? 0) > 8 ? (
            <a href={shopUrl} {...newTab} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
              See all {page?.total}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {items.map((l) => (
          <a key={l.id} href={`${rezlify}/item/${l.slug}-${l.id}`} {...newTab} className={cn(cardClass(look), "group overflow-hidden")}>
            <span className="block overflow-hidden bg-white">
              <Img src={l.photo?.url} alt={l.title} className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
            </span>
            <span className="block p-4">
              <span className="line-clamp-2 text-sm font-medium text-[var(--bz-ink)]">{l.title}</span>
              <span className="mt-1.5 block font-bold text-[var(--bz-ink)]">{naira(l.price / 100)}</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

function Lawyer({ index }: { index: number }) {
  const { shop, look } = useBiz();
  const l = shop?.lawyer;
  return (
    <div className={WRAP}>
      <Title kicker="Practice" title="Areas of practice" index={index} />
      <ul className="flex flex-wrap gap-2.5">
        {(l?.practiceAreas ?? []).map((a) => (
          <li key={a} className={cn(cardClass(look), "px-5 py-2.5 text-sm font-semibold text-[var(--bz-ink)]")}>
            {a}
          </li>
        ))}
      </ul>
      {l ? (
        <p className="mt-6 text-sm text-[var(--bz-muted)]">
          Called to the Bar in {l.callYear} ({l.yearsAtBar} years) · NBA {l.nbaBranch} branch{l.languages.length ? ` · Speaks ${l.languages.join(", ")}` : ""}
        </p>
      ) : null}
    </div>
  );
}

function Testimonials({ index }: { index: number }) {
  const { c, look } = useBiz();
  return (
    <div className={WRAP}>
      <Title kicker="Testimonials" title={look === "friendly" ? "Kind words" : look === "bold" ? "Word on the street" : "What clients say"} index={index} />
      <div className="columns-1 gap-5 @2xl:columns-2 @5xl:columns-3">
        {c.testimonials.map((t, i) => (
          <figure key={`${t.name}${i}`} className={cn(cardClass(look), "mb-5 break-inside-avoid p-7")}>
            {t.rating ? <Stars value={t.rating} /> : <Icon name="quote" className="h-6 w-6 text-[var(--accent-text)]" />}
            <blockquote className={cn("mt-4 break-words text-[var(--bz-ink)]", look === "friendly" ? cn(serif, "text-[21px] leading-snug") : look === "bold" ? "text-lg font-semibold leading-snug" : "text-[16px] leading-relaxed")}>“{t.quote}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              {t.photoUrl ? (
                <Img src={t.photoUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_14%,transparent)] font-bold text-[var(--accent-text)]">{t.name.charAt(0)}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-[var(--bz-ink)]">{t.name}</span>
                {t.role ? <span className="block truncate text-xs text-[var(--bz-muted)]">{t.role}</span> : null}
              </span>
              {t.social?.url ? (
                <a href={t.social.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`${t.name} on ${t.social.network}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--bz-muted)] ring-1 ring-[var(--bz-line)] hover:text-[var(--bz-ink)]">
                  <Icon name={t.social.network} className="h-4 w-4" />
                </a>
              ) : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

/** Verified reviews from jobs paid through Rezlify: the score, how the stars split, the latest. */
function Reviews({ index }: { index: number }) {
  const { shop, look, shopUrl, rating } = useBiz();
  const r = shop?.serviceReviews;
  const avg = rating?.average ?? 0;
  const count = rating?.count ?? 0;
  const stars = r?.summary.stars;
  return (
    <div className={WRAP}>
      <Title kicker="Verified reviews" title={look === "bold" ? "Rated by real customers" : "Rated on Rezlify"} intro="Only people who booked and paid through Rezlify can leave a review." index={index} />
      <div className="grid grid-cols-1 gap-6 @5xl:grid-cols-[320px_1fr]">
        <div className={cn(cardClass(look), "p-7")}>
          <p className="text-6xl font-extrabold tracking-tight text-[var(--bz-ink)]">{avg.toFixed(1)}</p>
          <div className="mt-2">
            <Stars value={avg} className="h-5 w-5" />
          </div>
          <p className="mt-2 text-sm text-[var(--bz-muted)]">
            {count} review{count === 1 ? "" : "s"}
          </p>
          {stars ? (
            <ul className="mt-6 space-y-2">
              {(["5", "4", "3", "2", "1"] as const).map((s) => {
                const n = stars[s] ?? 0;
                return (
                  <li key={s} className="flex items-center gap-3 text-xs text-[var(--bz-muted)]">
                    <span className="w-3">{s}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bz-soft)]">
                      <span className="block h-full rounded-full bg-[#F5A524]" style={{ width: `${count ? (n / count) * 100 : 0}%` }} />
                    </span>
                    <span className="w-6 text-right">{n}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <a href={`${shopUrl}#reviews`} {...newTab} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
            Read them all on Rezlify
            <Icon name="arrow" className="h-4 w-4" />
          </a>
        </div>
        {r?.latest?.length ? (
          <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
            {r.latest.slice(0, 4).map((rv) => (
              <figure key={rv.id} className={cn(cardClass(look), "p-6")}>
                <div className="flex items-center justify-between gap-3">
                  <Stars value={rv.rating} />
                  {rv.service?.trade ? <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-[var(--bz-muted)]">{rv.service.trade}</span> : null}
                </div>
                {rv.comment ? <blockquote className="mt-3 break-words text-[15px] leading-relaxed text-[var(--bz-ink)]">“{rv.comment}”</blockquote> : null}
                {rv.photos?.length ? (
                  <div className="mt-3 flex gap-2">
                    {rv.photos.slice(0, 3).map((p, i) => (
                      <Img key={i} src={p.url} alt="" className="h-16 w-16 rounded-[var(--bz-r-sm)] object-cover" />
                    ))}
                  </div>
                ) : null}
                <figcaption className="mt-4 flex items-center gap-2 text-xs font-semibold text-[var(--bz-muted)]">
                  <Icon name="check" className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  {rv.reviewer.name} · paid through Rezlify
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Faq({ index }: { index: number }) {
  const { c, look } = useBiz();
  return (
    <div className={cn(WRAP, "max-w-3xl")}>
      <Title kicker="Questions" title={look === "friendly" ? "You might be wondering" : "Good to know"} center index={index} />
      <div className={cn(look === "bold" ? "border-t border-[var(--bz-line)]" : "space-y-3")}>
        {c.faq.map((f, i) => (
          <details key={`${f.q}${i}`} className={cn("group", look === "bold" ? "border-b border-[var(--bz-line)]" : cn(cardClass(look), "px-6"))} open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-[var(--bz-ink)] [&::-webkit-details-marker]:hidden">
              <span className={cn("min-w-0 break-words", look === "bold" && "text-lg uppercase")}>{f.q}</span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_12%,transparent)] text-[var(--accent-text)] transition-transform duration-300 group-open:rotate-45">
                <Icon name="plus" className="h-4 w-4" />
              </span>
            </summary>
            <p className="whitespace-pre-line break-words pb-5 text-[15px] leading-relaxed text-[var(--bz-muted)]">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Cta() {
  const { c, look, book, whatsapp, shopUrl } = useBiz();
  const cta = c.cta!;
  const button =
    cta.button === "whatsapp" && whatsapp
      ? { href: waLink(whatsapp), label: "Chat on WhatsApp", icon: "whatsapp" as const }
      : cta.button === "call" && c.contact.phone
        ? { href: `tel:${c.contact.phone}`, label: `Call ${c.contact.phone}`, icon: "phone" as const }
        : cta.button === "shop"
          ? { href: shopUrl, label: "Shop on Rezlify", icon: "bag" as const }
          : book;
  return (
    <div className={cn(WRAP, "py-14 @3xl:py-20")}>
      <div className={cn("relative isolate overflow-hidden px-7 py-16 text-center @3xl:px-16", look === "bold" ? "rounded-[var(--bz-r-md)] border border-[var(--bz-line)] bg-[var(--bz-card)] text-[var(--bz-ink)]" : cn(radius(look, "lg"), "bg-[var(--bz-accent)] text-[var(--accent-ink)]"))}>
        <span className="absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-white/15 blur-2xl" aria-hidden />
        <span className="absolute -bottom-20 -left-12 -z-10 h-64 w-64 rounded-full bg-black/10 blur-2xl" aria-hidden />
        <h2 className={cn("mx-auto max-w-2xl break-words", look === "bold" ? "text-4xl font-black uppercase leading-[0.95] tracking-tight @3xl:text-6xl" : look === "friendly" ? cn(serif, "text-4xl @3xl:text-5xl") : "text-3xl font-bold tracking-tight @3xl:text-5xl")}>{cta.title}</h2>
        {cta.text ? <p className="mx-auto mt-4 max-w-xl opacity-85">{cta.text}</p> : null}
        <a href={button.href} {...newTab} className={cn(btn(look, look === "bold" ? "solid" : "light", "lg"), "mt-9")}>
          <Icon name={button.icon} className="h-5 w-5" />
          {button.label}
        </a>
      </div>
    </div>
  );
}

function Contact({ index }: { index: number }) {
  const { c, look, shop, site, place, whatsapp } = useBiz();
  const a = shop?.artisan;
  const address = c.contact.showAddress ? site.shop.address : null;
  const where = address ? `${address}${place ? `, ${place}` : ""}` : null;
  const hours = c.contact.hours ?? shop?.openingHours ?? null;
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where ?? place ?? "")}`;
  const rows = [
    whatsapp ? { icon: "whatsapp" as const, label: "WhatsApp", value: whatsapp, href: waLink(whatsapp), tab: true } : null,
    c.contact.phone ? { icon: "phone" as const, label: "Call", value: c.contact.phone, href: `tel:${c.contact.phone}`, tab: false } : null,
    c.contact.email ? { icon: "mail" as const, label: "Email", value: c.contact.email, href: `mailto:${c.contact.email}`, tab: false } : null,
    where ? { icon: "pin" as const, label: "Visit", value: where, href: map, tab: true } : null,
  ].filter(Boolean) as { icon: "whatsapp" | "phone" | "mail" | "pin"; label: string; value: string; href: string; tab: boolean }[];

  return (
    <div className={WRAP}>
      <Title kicker="Contact" title={look === "friendly" ? "Say hello" : look === "bold" ? "Let's work" : "Get in touch"} index={index} />
      <div className="grid grid-cols-1 gap-5 @5xl:grid-cols-[1.2fr_1fr]">
        <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
          {rows.map((r) => (
            <a key={r.label} href={r.href} {...(r.tab ? newTab : {})} className={cn(cardClass(look), "group flex items-center gap-4 p-5 transition hover:-translate-y-0.5")}>
              <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--bz-accent)] text-[var(--accent-ink)]", look === "bold" ? "rounded-[var(--bz-r-md)]" : look === "friendly" ? "rounded-full" : "rounded-[var(--bz-r-sm)]")}>
                <Icon name={r.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--bz-muted)]">{r.label}</span>
                <span className="block break-words font-semibold text-[var(--bz-ink)]">{r.value}</span>
              </span>
            </a>
          ))}
        </div>
        <div className={cn(cardClass(look), "p-6")}>
          <p className={cn("text-[var(--bz-ink)]", look === "friendly" ? cn(serif, "text-2xl") : look === "bold" ? "text-xl font-black uppercase" : "text-lg font-bold")}>Where we work</p>
          <ul className="mt-4 space-y-3 text-[15px] text-[var(--bz-ink)]">
            {place ? (
              <li className="flex gap-3">
                <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" />
                <span>
                  {place}
                  {a?.travelKm && a.modes?.includes("home") ? <span className="block text-sm text-[var(--bz-muted)]">We come to you, up to {a.travelKm} km away</span> : null}
                </span>
              </li>
            ) : null}
            {(a?.modes ?? []).length ? (
              <li className="flex gap-3">
                <Icon name="home" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" />
                <span>{a!.modes.map((m) => MODES[m] ?? m).join(" · ")}</span>
              </li>
            ) : null}
            {hours ? (
              <li className="flex gap-3">
                <Icon name="clock" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" />
                <span className="whitespace-pre-line">{hours}</span>
              </li>
            ) : null}
          </ul>
          {where || place ? (
            <a href={map} {...newTab} className={cn(btn(look, "ghost"), "mt-6 w-full", look === "bold" && "border-[var(--bz-line)] text-[var(--bz-ink)]")}>
              <Icon name="pin" className="h-4 w-4" />
              Open in Google Maps
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
