"use client";

import { useEffect, useRef, useState } from "react";
import type { StoreBanner, StoreCollection, StoreShelf } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { Editable } from "@/components/sites/SectionEdit";
import { cn } from "@/lib/utils";
import { Icon, Img, ProductCard, ProductGrid, SectionTitle, naira, nairaWhole, serif, useStore, btnClass, wishItem } from "./kit";

/**
 * A store's home page: banners, the promise (payment protected, delivery, verified), categories,
 * then the shelves the owner switched on, in their order. Each look lays them out its own way.
 */

const SHELVES: Record<StoreShelf, { title: string; kicker: string; more?: Record<string, string> }> = {
  featured: { title: "Best Sellers", kicker: "Picked for you" },
  new: { title: "New Arrivals", kicker: "Just in", more: { sort: "newest" } },
  hot: { title: "Trending Now", kicker: "Most asked about this week", more: { sort: "hot" } },
  deals: { title: "Great Deals", kicker: "Small prices", more: { sort: "price_asc" } },
  buynow: { title: "Ready to Ship", kicker: "Pay now, protected", more: { buy_now: "1" } },
  popular: { title: "Customer Favourites", kicker: "Most viewed", more: { sort: "popular" } },
};

export function StoreHome() {
  const { content: c, store, look, links } = useStore();
  const on = c.sections.filter((s) => s.on).map((s) => s.key);
  const shelves = on.filter((k): k is StoreShelf => k in SHELVES && (store?.shelves[k as StoreShelf]?.length ?? 0) > 0);
  const ownSections = on.filter((k) => k.startsWith("col:") && (store?.collections?.[k.slice(4)]?.length ?? 0) > 0);
  const wrap = "mx-auto w-full max-w-[1400px] px-4 @3xl:px-10";

  const sections = on.flatMap((key) => {
    if (key.startsWith("col:")) {
      const col = c.collections?.find((x) => `col:${x.id}` === key);
      const items = col ? (store?.collections?.[col.id] ?? []) : [];
      return col && items.length ? [<Collection key={key} wrap={wrap} col={col} items={items} />] : [];
    }
    if (key === "categories" && (store?.categories.length ?? 0) > 1) return [<Categories key={key} wrap={wrap} />];
    if (key in SHELVES && shelves.includes(key as StoreShelf)) {
      const k = key as StoreShelf;
      const s = SHELVES[k];
      const title = k === "deals" && store?.dealsUnder ? `Under ${nairaWhole(store.dealsUnder)}` : s.title;
      const items = store!.shelves[k]!;
      return [<Shelf key={key} wrap={wrap} title={title} kicker={s.kicker} items={items} more={s.more ? links.products(s.more) : null} numbered={k === "featured" || k === "hot"} />];
    }
    if (key === "about" && c.about) return [<Story key={key} wrap={wrap} />];
    if (key === "testimonials" && c.testimonials.length) return [<Testimonials key={key} wrap={wrap} />];
    if (key === "faq" && c.faq.length) return [<Faq key={key} wrap={wrap} />];
    return [];
  });

  return (
    <main className={cn(look === "mega" ? "pb-16" : "pb-20 @3xl:pb-28")}>
      <Editable k="top" fixed>
        <Hero />
      </Editable>
      <PromiseBar wrap={wrap} />
      <div className={cn(look === "mega" ? "space-y-8 @3xl:space-y-12" : "space-y-20 @3xl:space-y-28", look === "mega" ? "mt-8 @3xl:mt-12" : "mt-16 @3xl:mt-24")}>
        {sections.map((el) => (
          <Editable key={String(el.key)} k={String(el.key)}>
            {el}
          </Editable>
        ))}
        {!shelves.length && !ownSections.length ? <EmptyShop wrap={wrap} /> : null}
      </div>
    </main>
  );
}

/* ----------------------------------- hero ----------------------------------- */

/** The owner's banners as slides; without any, a hero made from the page's headline and photo. */
function Hero() {
  const { content: c, site, page, look, links, store } = useStore();
  const banners: StoreBanner[] = (c.store?.banners ?? []).filter((b) => b.photoUrl);
  const name = page?.shop.name ?? site.shop.name;
  const fallbackPhoto = c.heroPhotoUrl ?? store?.shelves.featured?.[0]?.photo?.url ?? store?.shelves.new?.[0]?.photo?.url ?? null;
  const slides: StoreBanner[] = banners.length
    ? banners
    : [{ photo: "", photoUrl: fallbackPhoto, title: c.headline?.trim() || name, text: c.about?.split("\n")[0]?.slice(0, 140) ?? null, button: "Shop now", link: "products" }];
  const [at, setAt] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (slides.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = window.setInterval(() => setAt((i) => (i + 1) % slides.length), 6000);
    return () => window.clearInterval(timer.current);
  }, [slides.length]);

  const go = (i: number) => {
    window.clearInterval(timer.current);
    setAt((i + slides.length) % slides.length);
  };
  const s = slides[at] ?? slides[0];
  const href = links.target(s.link) ?? links.products();
  const dots =
    slides.length > 1 ? (
      <div className="flex items-center gap-2">
        {slides.map((_, i) => (
          <button key={i} type="button" aria-label={`Slide ${i + 1}`} onClick={() => go(i)} className={cn("h-1.5 rounded-full transition-all", i === at ? "w-7 bg-current" : "w-1.5 bg-current/40")} />
        ))}
      </div>
    ) : null;

  if (look === "boutique") {
    const words = (s.title ?? name).split(" ");
    const last = words.length > 1 ? words.pop() : null;
    return (
      <section className="mx-auto grid max-w-[1400px] @3xl:grid-cols-2">
        <div className="relative order-2 flex flex-col justify-center px-5 py-14 text-[var(--st-ink)] @3xl:order-1 @3xl:px-10 @5xl:px-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--st-muted)]">{name}</p>
          <h1 key={at} className={cn(serif, "sp-in mt-5 text-[44px] leading-[1] tracking-[-0.015em] @3xl:text-[64px] @5xl:text-[84px]")}>
            {words.join(" ")} {last ? <em>{last}</em> : null}
          </h1>
          {s.text ? <p className="mt-6 max-w-md text-[16px] leading-relaxed text-[var(--st-muted)]">{s.text}</p> : null}
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <a href={href} className="inline-flex h-14 items-center border border-[var(--st-ink)] bg-[var(--st-ink)] px-10 text-[12px] font-semibold uppercase tracking-[0.26em] text-[var(--st-bg)] transition-colors hover:bg-transparent hover:text-[var(--st-ink)]">
              {s.button || "Shop now"}
            </a>
            <span className="text-[var(--st-ink)]">{dots}</span>
          </div>
        </div>
        <div className="relative order-1 overflow-hidden @3xl:order-2">
          <Img key={at} src={s.photoUrl} alt="" className="sp-fade aspect-[4/5] h-full w-full object-cover @3xl:aspect-auto @3xl:min-h-[640px]" />
        </div>
      </section>
    );
  }

  if (look === "mega") {
    const cats = (store?.menu ?? []).slice(0, 9);
    return (
      <section className="mx-auto max-w-[1400px] px-3 pt-3 @3xl:px-6 @3xl:pt-5">
        <div className="grid gap-3 @5xl:grid-cols-[230px_minmax(0,1fr)_250px]">
          {/* Categories down the side */}
          <nav className="hidden rounded-xl bg-[var(--st-surface)] p-2 @5xl:block">
            {cats.map((c2) => (
              <a key={c2.slug} href={links.products({ category: c2.slug })} className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] text-[var(--st-ink)] hover:bg-[var(--st-soft)]">
                <span className="truncate">{c2.name}</span>
                <span className="text-[11px] text-[var(--st-muted)]">{c2.count}</span>
              </a>
            ))}
            <a href={links.products({ buy_now: "1" })} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] text-[var(--st-ink)] hover:bg-[var(--st-soft)]">
              <Icon name="bolt" className="h-4 w-4 text-[var(--accent-text)]" fill />
              Buy now
            </a>
            <a href={links.products()} className="flex items-center gap-1 px-3 py-2.5 text-[13px] font-semibold text-[var(--accent-text)]">
              See everything <Icon name="right" className="h-4 w-4" />
            </a>
          </nav>
          {/* Slides */}
          <div className="relative overflow-hidden rounded-xl bg-[var(--st-ink)] text-white">
            <a href={href} className="block">
              <Img key={at} src={s.photoUrl} alt="" className="sp-fade aspect-[16/10] w-full object-cover @3xl:aspect-[21/9] @5xl:h-[380px] @5xl:aspect-auto" />
              <span className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
              <span className="absolute inset-y-0 left-0 flex max-w-md flex-col justify-center p-6 @3xl:p-10">
                {s.title ? <span className="text-2xl font-extrabold leading-tight @3xl:text-4xl">{s.title}</span> : null}
                {s.text ? <span className="mt-2 text-sm text-white/85 @3xl:text-base">{s.text}</span> : null}
                <span className="mt-5 inline-flex h-10 w-fit items-center rounded-full bg-[var(--st-accent)] px-5 text-[13px] font-bold text-[var(--accent-ink)]">{s.button || "Shop now"}</span>
              </span>
            </a>
            {slides.length > 1 ? (
              <>
                <button type="button" aria-label="Previous" onClick={() => go(at - 1)} className="absolute left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 @3xl:flex items-center justify-center rounded-full bg-white/85 text-black">
                  <Icon name="left" className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Next" onClick={() => go(at + 1)} className="absolute right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 @3xl:flex items-center justify-center rounded-full bg-white/85 text-black">
                  <Icon name="right" className="h-4 w-4" />
                </button>
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-white">{dots}</span>
              </>
            ) : null}
          </div>
          {/* Two quick tiles */}
          <div className="hidden gap-3 @5xl:grid">
            <a href={links.products({ buy_now: "1" })} className="flex flex-col justify-between rounded-xl bg-[var(--st-surface)] p-5">
              <Icon name="shield" className="h-8 w-8 text-[var(--accent-text)]" />
              <span>
                <span className="block text-[15px] font-bold text-[var(--st-ink)]">Buy now, protected</span>
                <span className="mt-1 block text-[12px] text-[var(--st-muted)]">Your money is held until your order arrives.</span>
              </span>
            </a>
            <a href={links.products({ sort: "newest" })} className="flex flex-col justify-between rounded-xl bg-[var(--st-accent)] p-5 text-[var(--accent-ink)]">
              <Icon name="bolt" className="h-8 w-8" fill />
              <span>
                <span className="block text-[15px] font-bold">New arrivals</span>
                <span className="mt-1 block text-[12px] opacity-85">Fresh stock, added every week.</span>
              </span>
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative">
      <a href={href} className="group relative block overflow-hidden">
        <Img key={at} src={s.photoUrl} alt="" className="sp-fade h-[72vh] max-h-[760px] min-h-[460px] w-full object-cover transition-transform duration-[2000ms] group-hover:scale-[1.02]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1400px] flex-col items-start px-5 pb-12 text-white @3xl:px-10 @3xl:pb-16">
          {s.title ? <span className="max-w-3xl text-[40px] font-semibold leading-[1.02] tracking-[-0.03em] @3xl:text-[72px]">{s.title}</span> : null}
          {s.text ? <span className="mt-4 max-w-xl text-[16px] text-white/85">{s.text}</span> : null}
          <span className="mt-8 inline-flex h-12 items-center bg-white px-8 text-[14px] font-medium text-black">{s.button || "Shop now"}</span>
        </span>
      </a>
      {slides.length > 1 ? <span className="absolute bottom-6 right-6 text-white @3xl:right-10">{dots}</span> : null}
    </section>
  );
}

/* --------------------------------- promise --------------------------------- */

function PromiseBar({ wrap }: { wrap: string }) {
  const { look, site, content: c } = useStore();
  const items = [
    { icon: "shield" as const, title: "Payment protected", text: "Held by Rezlify until your order arrives" },
    { icon: "truck" as const, title: "Delivery or pick-up", text: c.contact.hours ? `Open ${c.contact.hours}` : "Choose what suits you at checkout" },
    { icon: (site.shop.isVerified ? "check" : "chat") as "check" | "chat", title: site.shop.isVerified ? "Verified seller" : "Real people", text: site.shop.isVerified ? "ID checked by Rezlify" : "Message us any time before you pay" },
  ];

  if (look === "mega") {
    return (
      <div className={cn(wrap, "mt-3 @3xl:mt-4")}>
        <div className="grid grid-cols-1 gap-2 rounded-xl bg-[var(--st-surface)] p-3 @2xl:grid-cols-3">
          {items.map((i) => (
            <div key={i.title} className="flex items-center gap-3 px-2 py-1.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--st-soft)] text-[var(--accent-text)]">
                <Icon name={i.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-[var(--st-ink)]">{i.title}</span>
                <span className="block truncate text-[12px] text-[var(--st-muted)]">{i.text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("border-y border-[var(--st-line)]", look === "boutique" ? "bg-[var(--st-soft)]" : "")}>
      <div className={cn(wrap, "grid grid-cols-1 divide-y divide-[var(--st-line)] @3xl:grid-cols-3 @3xl:divide-x @3xl:divide-y-0")}>
        {items.map((i) => (
          <div key={i.title} className="flex items-center gap-4 py-5 @3xl:justify-center @3xl:px-6">
            <Icon name={i.icon} className="h-6 w-6 shrink-0 text-[var(--st-ink)]" stroke={1.3} />
            <span>
              <span className={cn("block text-[var(--st-ink)]", look === "boutique" ? "text-[11px] font-semibold uppercase tracking-[0.22em]" : "text-[14px] font-medium")}>{i.title}</span>
              <span className="mt-0.5 block text-[13px] text-[var(--st-muted)]">{i.text}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- categories -------------------------------- */

function Categories({ wrap }: { wrap: string }) {
  const { store, look, links } = useStore();
  const cats = (store?.categories ?? []).slice(0, 8);

  if (look === "mega") {
    return (
      <section className={wrap}>
        <div className="overflow-hidden rounded-xl bg-[var(--st-surface)]">
          <SectionTitle title="Shop by Category" action={{ href: links.products(), label: "See all" }} />
          <div className="grid grid-cols-4 gap-1 p-3 @3xl:grid-cols-8">
            {cats.map((c) => (
              <a key={c.slug} href={links.products({ category: c.slug })} className="group flex flex-col items-center gap-2 rounded-lg p-2 text-center hover:bg-[var(--st-soft)]">
                <Img src={c.photoUrl} className="aspect-square w-full max-w-[96px] rounded-full object-cover ring-1 ring-[var(--st-line)]" />
                <span className="line-clamp-2 text-[12px] leading-4 text-[var(--st-ink)]">{c.name}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (look === "boutique") {
    return (
      <section className={wrap}>
        <SectionTitle title="Shop by Category" />
        <div className="no-scrollbar -mx-4 flex snap-x gap-6 overflow-x-auto px-4 @3xl:mx-0 @3xl:grid @3xl:grid-cols-4 @3xl:gap-10 @3xl:overflow-visible @3xl:px-0">
          {cats.map((c) => (
            <a key={c.slug} href={links.products({ category: c.slug })} className="group w-40 shrink-0 snap-start text-center @3xl:w-auto">
              <span className="block overflow-hidden rounded-full">
                <Img src={c.photoUrl} className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </span>
              <span className={cn(serif, "mt-4 block text-xl text-[var(--st-ink)] @3xl:text-2xl")}>{c.name}</span>
              <span className="mt-1 block text-[11px] uppercase tracking-[0.2em] text-[var(--st-muted)]">{c.count} pieces</span>
            </a>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className={wrap}>
      <SectionTitle kicker="Collections" title="Shop by category" action={{ href: links.products(), label: "View all" }} />
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:gap-5">
        {cats.slice(0, 4).map((c) => (
          <a key={c.slug} href={links.products({ category: c.slug })} className="group relative block overflow-hidden">
            <Img src={c.photoUrl} className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-4 text-white">
              <span className="block text-[17px] font-medium">{c.name}</span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-white/80">
                Shop now <Icon name="arrow" className="h-3.5 w-3.5" />
              </span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------- shelves --------------------------------- */

function Shelf({ wrap, title, kicker, items, more, numbered }: { wrap: string; title: string; kicker: string; items: ListingSummary[]; more: string | null; numbered: boolean }) {
  const { look } = useStore();
  const action = more && items.length >= 4 ? { href: more, label: look === "boutique" ? "View all" : look === "mega" ? "See all" : "View all" } : null;

  if (look === "mega") {
    return (
      <section className={wrap}>
        <div className="overflow-hidden rounded-xl bg-[var(--st-surface)]">
          <SectionTitle title={title} action={action} />
          <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto p-2 @3xl:gap-3 @3xl:p-3">
            {items.map((l) => (
              <div key={l.id} className="w-[46%] shrink-0 snap-start @2xl:w-[31%] @3xl:w-[23%] @5xl:w-[calc((100%-3.75rem)/6)]">
                <ProductCard l={l} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={wrap}>
      <SectionTitle kicker={kicker} title={title} action={action} />
      <ProductGrid items={items.slice(0, look === "boutique" ? 8 : 8)} numbered={numbered && look === "boutique"} />
      {action ? (
        <div className="mt-10 text-center @2xl:hidden">
          <a href={action.href} className={cn(btnClass(look, "ghost"), "w-auto px-10")}>
            {action.label}
          </a>
        </div>
      ) : null}
    </section>
  );
}

/* ----------------------------- story, words, faq ----------------------------- */

function Story({ wrap }: { wrap: string }) {
  const { content: c, look, site, page } = useStore();
  const photo = c.galleryPhotos?.[0]?.url ?? c.heroPhotoUrl ?? null;
  const name = page?.shop.name ?? site.shop.name;
  return (
    <section className={cn(look === "mega" ? wrap : "")}>
      <div className={cn("grid items-center", look === "mega" ? "gap-0 overflow-hidden rounded-xl bg-[var(--st-surface)] @3xl:grid-cols-2" : "mx-auto max-w-[1400px] gap-10 px-4 @3xl:grid-cols-2 @3xl:gap-16 @3xl:px-10")}>
        {photo ? <Img src={photo} className={cn("w-full object-cover", look === "mega" ? "aspect-[4/3] h-full" : "aspect-[4/5] @3xl:aspect-[5/6]")} /> : null}
        <div className={cn(look === "mega" ? "p-6 @3xl:p-10" : "", !photo && "@3xl:col-span-2 @3xl:max-w-3xl")}>
          <p className={cn("text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--st-muted)]")}>Our story</p>
          <h2 className={cn("mt-4 text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-4xl leading-tight @3xl:text-6xl") : "text-3xl font-semibold tracking-[-0.02em] @3xl:text-4xl")}>
            {look === "boutique" ? (
              <>
                About <em>{name}</em>
              </>
            ) : (
              `About ${name}`
            )}
          </h2>
          <p className="mt-6 whitespace-pre-line text-[16px] leading-relaxed text-[var(--st-muted)]">{c.about}</p>
        </div>
      </div>
    </section>
  );
}

function Testimonials({ wrap }: { wrap: string }) {
  const { content: c, look } = useStore();
  return (
    <section className={wrap}>
      <div className={cn(look === "mega" && "rounded-xl bg-[var(--st-surface)] pb-4")}>
        <SectionTitle kicker="Reviews" title="What Customers Say" />
        <div className={cn("grid gap-5 @3xl:grid-cols-3", look === "mega" && "px-4")}>
          {c.testimonials.slice(0, 6).map((t, i) => (
            <figure key={`${t.name}${i}`} className={cn("flex flex-col p-7", look === "boutique" ? "bg-[var(--st-soft)]" : look === "mega" ? "rounded-lg bg-[var(--st-soft)]" : "border border-[var(--st-line)]")}>
              {t.rating ? (
                <span className="flex text-[var(--st-ink)]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Icon key={n} name="star" className="h-4 w-4" fill={n <= t.rating!} />
                  ))}
                </span>
              ) : null}
              <blockquote className={cn("mt-4 flex-1 text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-xl leading-snug") : "text-[15px] leading-relaxed")}>&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                {t.photoUrl ? <Img src={t.photoUrl} className="h-10 w-10 rounded-full object-cover" /> : null}
                <span>
                  <span className="block text-[14px] font-semibold text-[var(--st-ink)]">{t.name}</span>
                  {t.role ? <span className="block text-[12px] text-[var(--st-muted)]">{t.role}</span> : null}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ wrap }: { wrap: string }) {
  const { content: c, look } = useStore();
  return (
    <section className={cn(wrap, "max-w-4xl")}>
      <div className={cn(look === "mega" && "rounded-xl bg-[var(--st-surface)] pb-2")}>
        <SectionTitle kicker="Help" title="Good to Know" />
        <div className={cn("divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]", look === "mega" && "mx-4 border-y-0")}>
          {c.faq.map((f, i) => (
            <details key={`${f.q}${i}`} className="group py-5" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium text-[var(--st-ink)] [&::-webkit-details-marker]:hidden">
                {f.q}
                <Icon name="plus" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[var(--st-muted)]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function EmptyShop({ wrap }: { wrap: string }) {
  const { look } = useStore();
  return (
    <section className={wrap}>
      <div className={cn("px-6 py-20 text-center", look === "mega" ? "rounded-xl bg-[var(--st-surface)]" : "border border-[var(--st-line)]")}>
        <p className={cn("text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-3xl") : "text-xl font-semibold")}>New products are on their way</p>
        <p className="mt-2 text-[var(--st-muted)]">Check back soon, or message us for what you need.</p>
      </div>
    </section>
  );
}

/* ------------------------------ their own sections ------------------------------ */

/** A section the owner made: their name, their products, in one of four styles. */
function Collection({ wrap, col, items }: { wrap: string; col: StoreCollection; items: ListingSummary[] }) {
  const { look } = useStore();
  const anchor = `col-${col.id}`;
  const panel = look === "mega" ? "overflow-hidden rounded-xl bg-[var(--st-surface)]" : "";
  const intro = col.text ? <p className={cn("-mt-4 mb-8 max-w-2xl text-[15px] text-[var(--st-muted)] @3xl:-mt-6", look === "mega" && "mx-4 mb-3 mt-3")}>{col.text}</p> : null;

  if (col.style === "banner") return <BannerCollection wrap={wrap} col={col} items={items} anchor={anchor} />;
  if (col.style === "spotlight") return <Spotlight wrap={wrap} col={col} items={items} anchor={anchor} />;

  if (col.style === "carousel") {
    return (
      <section id={anchor} className={cn(wrap, "scroll-mt-28")}>
        <div className={panel}>
          <SectionTitle kicker="Collection" title={col.title} />
          {intro}
          <Carousel items={items} />
        </div>
      </section>
    );
  }

  return (
    <section id={anchor} className={cn(wrap, "scroll-mt-28")}>
      <div className={panel}>
        <SectionTitle kicker="Collection" title={col.title} />
        {intro}
        <div className={cn(look === "mega" && "p-3")}>
          <ProductGrid items={items} numbered={look === "boutique"} />
        </div>
      </div>
    </section>
  );
}

/** One swipeable row, with arrows on computers. */
function Carousel({ items }: { items: ListingSummary[] }) {
  const { look } = useStore();
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<{ start: boolean; end: boolean }>({ start: true, end: false });

  function check() {
    const el = row.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }
  useEffect(check, [items.length]);
  const by = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.85, behavior: "smooth" });

  const arrow = (dir: 1 | -1) => (
    <button
      type="button"
      aria-label={dir === 1 ? "More" : "Back"}
      onClick={() => by(dir)}
      disabled={dir === 1 ? edge.end : edge.start}
      className={cn(
        "absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center bg-[var(--st-surface)] text-[var(--st-ink)] shadow-lg transition-opacity disabled:pointer-events-none disabled:opacity-0 @3xl:flex",
        look === "boutique" ? "border border-[var(--st-line)]" : "rounded-full",
        dir === 1 ? "-right-3" : "-left-3",
      )}
    >
      <Icon name={dir === 1 ? "right" : "left"} className="h-5 w-5" />
    </button>
  );

  return (
    <div className="relative">
      {arrow(-1)}
      <div ref={row} onScroll={check} className={cn("no-scrollbar flex snap-x snap-mandatory overflow-x-auto", look === "mega" ? "gap-2 p-3 @3xl:gap-3" : "gap-4 @3xl:gap-6")}>
        {items.map((l, i) => (
          <div key={l.id} className={cn("shrink-0 snap-start", look === "mega" ? "w-[46%] @2xl:w-[31%] @3xl:w-[23%] @5xl:w-[calc((100%-3.75rem)/6)]" : "w-[70%] @2xl:w-[42%] @3xl:w-[30%] @5xl:w-[calc((100%-4.5rem)/4)]")}>
            <ProductCard l={l} index={look === "boutique" ? i : undefined} />
          </div>
        ))}
      </div>
      {arrow(1)}
    </div>
  );
}

/** A wide photo with their words and a button, then the products. */
function BannerCollection({ wrap, col, items, anchor }: { wrap: string; col: StoreCollection; items: ListingSummary[]; anchor: string }) {
  const { look } = useStore();
  const photo = col.photoUrl ?? items[0]?.photo?.url ?? null;
  const goTo = () => document.getElementById(`${anchor}-items`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section id={anchor} className={cn(look === "mega" ? wrap : look === "boutique" ? "" : wrap, "scroll-mt-28")}>
      <div className={cn("relative isolate overflow-hidden", look === "mega" && "rounded-xl")}>
        <Img src={photo} className={cn("w-full object-cover", look === "boutique" ? "h-[62vh] min-h-[420px] max-h-[720px]" : "aspect-[4/5] @2xl:aspect-[16/7]")} />
        <span className={cn("absolute inset-0 -z-0", look === "boutique" ? "bg-black/30" : "bg-gradient-to-t from-black/70 via-black/20 to-transparent")} />
        <div
          className={cn(
            "absolute inset-0 flex flex-col p-6 text-white @3xl:p-12",
            look === "boutique" ? "items-center justify-center text-center" : "items-start justify-end",
          )}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/80">Collection</p>
          <h2 className={cn("mt-3 max-w-3xl", look === "boutique" ? cn(serif, "text-[44px] leading-none @3xl:text-[76px]") : look === "mega" ? "text-3xl font-extrabold @3xl:text-5xl" : "text-4xl font-semibold tracking-[-0.03em] @3xl:text-6xl")}>{col.title}</h2>
          {col.text ? <p className="mt-4 max-w-xl text-[15px] text-white/85 @3xl:text-[17px]">{col.text}</p> : null}
          <button
            type="button"
            onClick={goTo}
            className={cn(
              "mt-7 inline-flex h-12 items-center px-8 text-[13px] font-semibold",
              look === "boutique" ? "border border-white uppercase tracking-[0.24em] hover:bg-white hover:text-black" : look === "mega" ? "rounded-full bg-[var(--st-accent)] text-[var(--accent-ink)]" : "bg-white text-black",
            )}
          >
            {col.button || "Shop the collection"}
          </button>
        </div>
      </div>
      <div id={`${anchor}-items`} className={cn("scroll-mt-28", look === "mega" ? "mt-3 rounded-xl bg-[var(--st-surface)] p-3" : look === "boutique" ? cn(wrap, "mt-12") : "mt-10")}>
        <ProductGrid items={items} />
      </div>
    </section>
  );
}

/** One product large, the rest beside it. */
function Spotlight({ wrap, col, items, anchor }: { wrap: string; col: StoreCollection; items: ListingSummary[]; anchor: string }) {
  const { look, links, cart, wish, quickAdd, framed } = useStore();
  const [hero, ...rest] = items;
  const href = links.product(hero);
  const linkProps = framed || !links.productOnStore ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const saved = wish?.has(hero.id) ?? false;

  return (
    <section id={anchor} className={cn(wrap, "scroll-mt-28")}>
      <div className={cn(look === "mega" && "overflow-hidden rounded-xl bg-[var(--st-surface)] pb-3")}>
        <SectionTitle kicker="Spotlight" title={col.title} />
        {col.text ? <p className={cn("-mt-4 mb-8 max-w-2xl text-[15px] text-[var(--st-muted)] @3xl:-mt-6", look === "mega" && "mx-4 mb-3 mt-3")}>{col.text}</p> : null}
        <div className={cn("grid gap-6 @5xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @5xl:gap-10", look === "mega" && "gap-3 px-3 pt-3 @5xl:gap-3")}>
          {/* The star */}
          <div className={cn("relative grid self-start overflow-hidden @3xl:grid-cols-2 @5xl:grid-cols-1", look === "mega" ? "rounded-lg bg-[var(--st-soft)]" : "bg-[var(--st-soft)]")}>
            <a href={href} {...linkProps} className="group block overflow-hidden">
              <Img src={hero.photo?.url} alt={hero.title} className="aspect-square h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] @5xl:aspect-[4/3]" />
            </a>
            <div className="flex flex-col justify-center p-6 @3xl:p-8">
              <a href={href} {...linkProps} className={cn("text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-3xl leading-tight @3xl:text-4xl") : "text-xl font-semibold @3xl:text-2xl")}>
                {hero.title}
              </a>
              <p className="mt-2 text-xl font-bold text-[var(--st-ink)]">{naira(hero.price)}</p>
              {hero.highlights.length ? <p className="mt-2 text-[13px] text-[var(--st-muted)]">{hero.highlights.slice(0, 3).join(" · ")}</p> : null}
              <div className="mt-6 flex gap-2">
                {hero.canBuyNow && cart ? (
                  <button type="button" onClick={() => quickAdd(hero)} className={cn(btnClass(look, "solid"), "flex-1")}>
                    <Icon name="bag" className="h-4 w-4" />
                    Add to bag
                  </button>
                ) : (
                  <a href={href} {...linkProps} className={cn(btnClass(look, "solid"), "flex-1")}>
                    View it
                  </a>
                )}
                {wish ? (
                  <button type="button" onClick={() => wish.toggle(wishItem(hero))} aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} className={cn("flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--st-line)]", look === "mega" && "h-9 w-9 rounded-md")}>
                    <Icon name="heart" className={cn("h-5 w-5", saved && "text-[#E0465E]")} fill={saved} />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
          {/* The rest */}
          {rest.length ? (
            <div className={cn("grid grid-cols-2 content-start", look === "mega" ? "gap-2" : "gap-x-4 gap-y-8")}>
              {rest.slice(0, 4).map((l) => (
                <ProductCard key={l.id} l={l} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
