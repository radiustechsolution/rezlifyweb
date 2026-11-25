"use client";

import { BrandLogo } from "@/components/sites/BrandLogo";
import { Editable, EditPhoto, EditText } from "@/components/sites/SectionEdit";
import { Icon } from "@/components/store/kit";
import { brandOf } from "@/lib/brand-mark";
import { POLICY_TITLES, type PolicyKey, type SiteSection, type StoreShelf } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { naira, Photo, T, usePool, useShop, WRAP } from "./ShopApp";

/**
 * Fresh: the friendly store template for groceries, foodstuff and beauty products (from Organic
 * Store and Natural Nurture). Product photos on light grounds, a serif headline, a dark band of
 * feature boxes, category cards, a pick of the day between reviews, a founder block, and help
 * boxes above the footer. It shares the bag, search and pages with the other shop templates.
 */

// Written out here (not imported from ShopApp's): this file and ShopApp import each other.
const head = "[font-family:var(--rz-font-head)] [font-weight:var(--rz-head-weight)]";
const title = cn(head, "text-[28px] leading-tight tracking-[-0.01em] @3xl:text-[38px]");

function go(kind: "solid" | "dark" | "light" = "solid", size: "md" | "lg" = "md") {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--rz-r-btn)] text-[12px] font-bold uppercase tracking-[0.08em] transition hover:brightness-110",
    size === "lg" ? "h-12 px-7" : "h-10 px-5",
    kind === "solid" && "bz-solid bg-[var(--sh-accent)] text-[var(--sh-accent-ink)]",
    kind === "dark" && "bg-[var(--sh-dark)] text-white",
    kind === "light" && "bg-white text-[var(--sh-ink)]",
  );
}

/** The little sprig under section titles (Organic Store). */
function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 16" aria-hidden className={cn("mx-auto mt-3 h-4 w-12 text-[var(--sh-accent)]", className)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M2 8h44" />
      <path d="M14 8c3-5 8-6 12-5-3 3-7 5-12 5Z" fill="currentColor" stroke="none" opacity=".85" />
      <path d="M26 8c3 5 8 6 12 5-3-3-7-5-12-5Z" fill="currentColor" stroke="none" opacity=".55" />
    </svg>
  );
}

function Heading({ id, def, sub, light }: { id: string; def: string; sub?: string | null; light?: boolean }) {
  return (
    <div className="mb-10 text-center @3xl:mb-12">
      <T k={`${id}/title`} def={def} as="h2" max={60} className={cn(title, "block", light && "text-white")} />
      <Sprig />
      {sub !== undefined ? <T k={`${id}/intro`} def={sub} as="p" max={160} className={cn("mx-auto mt-3 block max-w-lg text-[15px]", light ? "text-white/70" : "text-[var(--sh-muted)]")} /> : null}
    </div>
  );
}

/* ---------------------------------- header --------------------------------- */

export function FreshHeader({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const { c, site, page, accent, links, cart, openBag, shopName, framed, store } = useShop();
  const menu = (store?.menu ?? store?.categories ?? []).slice(0, 4);
  return (
    <header className={cn("z-30 border-b border-[var(--sh-line)] bg-[var(--sh-bg)]", framed ? "relative" : "sticky top-0")}>
      <div className={cn(WRAP, "flex h-[72px] items-center gap-6 @3xl:h-[88px]")}>
        <button type="button" onClick={onMenu} aria-label="Menu" className="-ml-2 flex h-11 w-11 items-center justify-center @5xl:hidden">
          <Icon name="menu" className="h-6 w-6" />
        </button>
        <a href={links.home} className="min-w-0">
          <BrandLogo
            brand={brandOf(c.brand, shopName)}
            shopName={shopName}
            shopPhoto={site.shop.logoUrl ?? page?.shop.profilePhotoUrl ?? null}
            accent={accent}
            size={40}
            letterFallback
            nameClass={cn(head, "truncate text-[20px]")}
          />
        </a>
        <nav className="mx-auto hidden items-center gap-8 text-[15px] font-medium @5xl:flex">
          <a href={links.products()} className="hover:text-[var(--sh-accent)]">
            <T k="nav/all" def="Everything" max={20} />
          </a>
          {menu.map((m) => (
            <a key={m.slug} href={links.products({ category: m.slug })} className="hover:text-[var(--sh-accent)]">
              {m.name}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 @5xl:ml-0">
          <button type="button" onClick={onSearch} aria-label="Search" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[var(--sh-soft)]">
            <Icon name="search" className="h-[22px] w-[22px]" />
          </button>
          <button type="button" onClick={openBag} aria-label={`Basket, ${cart?.count ?? 0} items`} className="relative flex h-11 items-center gap-2 rounded-full px-3 hover:bg-[var(--sh-soft)]">
            <Icon name="bag" className="h-[22px] w-[22px]" />
            <span className="hidden text-[14px] font-semibold @3xl:inline">Basket</span>
            {cart?.count ? <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--sh-accent)] px-1 text-[10px] font-bold text-[var(--sh-accent-ink)]">{cart.count}</span> : null}
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------- product card ------------------------------- */

export function FreshCard({ item }: { item: ListingSummary }) {
  const { links, cart, openBag } = useShop();
  const soldOut = item.inStock === false;
  const canAdd = cart && item.canBuyNow && !soldOut;
  return (
    <article className="group flex flex-col text-center">
      <a href={links.product(item)} className="relative block overflow-hidden rounded-[var(--rz-r-md)] bg-[var(--sh-card)]">
        <Photo src={item.photo?.url} alt={item.title} className="aspect-square w-full mix-blend-multiply transition duration-500 group-hover:scale-[1.05]" />
        {soldOut ? <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--sh-dark)] px-2.5 py-1 text-[11px] font-bold text-white">Sold out</span> : null}
      </a>
      <a href={links.product(item)} className="mt-3 block">
        <span className="block text-[12px] text-[var(--sh-muted)]">{item.category.name}</span>
        <span className={cn(head, "mt-1 line-clamp-2 block text-[15px] leading-snug")}>{item.title}</span>
        <span className="mt-1.5 block text-[15px] font-bold tabular-nums">{naira(item.price)}</span>
      </a>
      {canAdd ? (
        <button
          type="button"
          onClick={() => {
            cart.add(item.id);
            openBag();
          }}
          className="mx-auto mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--sh-line)] px-4 text-[12px] font-bold uppercase tracking-[0.06em] transition hover:border-[var(--sh-accent)] hover:bg-[var(--sh-accent)] hover:text-[var(--sh-accent-ink)]"
        >
          <Icon name="plus" className="h-3.5 w-3.5" />
          Add
        </button>
      ) : null}
    </article>
  );
}

/* ----------------------------------- home ----------------------------------- */

const SHELF_WORDS: Record<StoreShelf, string> = {
  new: "Fresh in",
  featured: "Our picks",
  hot: "Trending products",
  popular: "Best selling products",
  deals: "Under {price}",
  buynow: "Ready to buy now",
};
const SHELVES: StoreShelf[] = ["new", "featured", "hot", "popular", "deals", "buynow"];

export function FreshHome() {
  const { c, store } = useShop();
  const on = c.sections.filter((s) => s.on).map((s) => s.key);
  return (
    <>
      <Editable k="top" fixed>
        <Hero />
      </Editable>
      <Features />
      {!store?.total ? <Empty /> : null}
      {on.map((k) => (
        <Editable key={k} k={k}>
          <Section k={k} />
        </Editable>
      ))}
      <Help />
    </>
  );
}

function Section({ k }: { k: SiteSection }) {
  const { store, c, links } = useShop();
  if ((SHELVES as string[]).includes(k)) {
    const items = store?.shelves?.[k as StoreShelf] ?? [];
    if (!items.length) return null;
    const name = SHELF_WORDS[k as StoreShelf].replace("{price}", store?.dealsUnder ? naira(store.dealsUnder * 100) : "a little");
    const more = k === "deals" ? links.products({ sort: "price_asc" }) : k === "buynow" ? links.products({ buy_now: "1" }) : k === "hot" ? links.products({ sort: "hot" }) : k === "popular" ? links.products({ sort: "popular" }) : links.products();
    return (
      <>
        <Shelf id={k} name={name} items={items} more={more} />
        {/* The offer strip sits after the first row of products. */}
        {k === on1(c.sections) ? <Strip /> : null}
      </>
    );
  }
  if (k.startsWith("col:")) {
    const id = k.slice(4);
    const col = c.collections?.find((x) => x.id === id);
    const items = store?.collections?.[id] ?? [];
    return col && items.length ? <Shelf id={`col-${id}`} name={col.title} sub={col.text} items={items} more={links.products()} own /> : null;
  }
  switch (k) {
    case "categories":
      return (store?.categories?.length ?? 0) > 0 ? <Categories /> : null;
    case "about":
      return c.about?.trim() ? <Founder /> : null;
    case "highlights":
      return c.highlights.length ? <Numbers /> : null;
    case "gallery":
      return (c.galleryPhotos ?? []).some((g) => g.url) ? <Gallery /> : null;
    case "testimonials":
      return c.testimonials.length ? <Reviews /> : null;
    case "faq":
      return c.faq.length ? <Faq /> : null;
    case "cta":
      return c.cta?.title ? <Closing /> : null;
    default:
      return null;
  }
}

/** The first product shelf that's switched on (the offer strip follows it). */
function on1(sections: { key: SiteSection; on: boolean }[]): SiteSection | null {
  return sections.find((s) => s.on && (SHELVES as string[]).includes(s.key))?.key ?? null;
}

/** A product photo on a light ground beside a serif headline and a green button. */
function Hero() {
  const { c, links, shopName } = useShop();
  const pool = usePool();
  const placed = c.images?.hero;
  return (
    <section className="relative overflow-hidden bg-[var(--sh-soft)]">
      <svg viewBox="0 0 200 200" aria-hidden className="pointer-events-none absolute -right-10 bottom-0 h-72 w-72 text-[var(--sh-accent)] opacity-[0.12]" fill="currentColor">
        <path d="M30 170C60 90 120 50 190 30c-20 70-60 130-160 140Z" />
        <path d="M60 160c20-40 50-70 90-90" stroke="white" strokeWidth="3" fill="none" />
      </svg>
      <div className={cn(WRAP, "relative grid items-center gap-10 py-14 @3xl:py-20 @5xl:grid-cols-2 @5xl:gap-16")}>
        <div className="relative">
          <Photo src={placed?.url ?? pool(0)} x={placed?.x} y={placed?.y} className="aspect-square w-full rounded-[var(--rz-r-lg)] @5xl:aspect-[5/4]" />
          <EditPhoto slot="hero" />
        </div>
        <div>
          <Sprig className="mt-0 @5xl:mx-0" />
          <T k="hero/kicker" def="Best quality products" className="mt-4 block text-center text-[14px] font-semibold @5xl:text-left" max={40} />
          <h1 className={cn(head, "mt-3 break-words text-center text-[clamp(36px,8cqw,64px)] leading-[1.08] @5xl:text-left")}>
            <EditText path="headline" value={c.headline?.trim() || shopName} max={80} />
          </h1>
          <T
            k="hero/intro"
            def={c.about?.trim().split("\n")[0]?.slice(0, 200) ?? "Quality you can trust, at fair prices. Order online, pay safely and get it delivered."}
            as="p"
            max={240}
            className="mt-5 block text-center text-[16px] leading-relaxed text-[var(--sh-muted)] @5xl:text-left"
          />
          <div className="mt-8 flex justify-center @5xl:justify-start">
            <a href={links.products()} className={go("solid", "lg")}>
              <Icon name="bag" className="h-4 w-4" />
              <T k="hero/button" def="Shop now" max={24} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Four feature boxes on a dark band (Organic Store): delivery, quality, prices, safe payment. */
function Features() {
  const { c } = useShop();
  const items = [
    { k: "delivery", icon: "truck" as const, def: "Fast delivery", sub: "Straight to your door" },
    { k: "quality", icon: "check" as const, def: "Quality checked", sub: "Fresh and genuine" },
    { k: "prices", icon: "tag" as const, def: "Fair prices", sub: "Good value, every day" },
    { k: "secure", icon: "shield" as const, def: "Pay safely", sub: "Held by Rezlify till it arrives" },
  ].filter((it) => c.texts?.[`feature/${it.k}`] !== null);
  return (
    <section className="bg-[var(--sh-dark)] py-8 @3xl:py-10">
      <ul className={cn(WRAP, "grid grid-cols-2 gap-3 @5xl:grid-cols-4 @5xl:gap-5")}>
        {items.map((it) => (
          <li key={it.k} className="flex flex-col items-start gap-3 rounded-[var(--rz-r-sm)] bg-white/[0.07] px-4 py-5 text-white @3xl:flex-row @3xl:items-center @3xl:gap-4 @3xl:px-6">
            <Icon name={it.icon} className="h-7 w-7 shrink-0 text-[var(--sh-accent)]" />
            <span className="min-w-0">
              <T k={`feature/${it.k}`} def={it.def} max={30} className={cn(head, "block text-[15px] @3xl:text-[17px]")} />
              <T k={`feature/${it.k}-text`} def={it.sub} max={40} className="mt-0.5 block text-[12px] text-white/65 @3xl:text-[13px]" />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Shelf({ id, name, sub, items, more, own }: { id: string; name: string; sub?: string | null; items: ListingSummary[]; more: string; own?: boolean }) {
  return (
    <section className={cn(WRAP, "py-16 @3xl:py-24")}>
      {own ? (
        <div className="mb-10 text-center @3xl:mb-12">
          <h2 className={title}>{name}</h2>
          <Sprig />
          {sub ? <p className="mx-auto mt-3 max-w-lg text-[15px] text-[var(--sh-muted)]">{sub}</p> : null}
        </div>
      ) : (
        <Heading id={id} def={name} />
      )}
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 @3xl:grid-cols-4 @3xl:gap-x-6">
        {items.slice(0, 8).map((l) => (
          <FreshCard key={l.id} item={l} />
        ))}
      </div>
      <div className="mt-12 text-center">
        <a href={more} className={go("dark")}>
          View all
        </a>
      </div>
    </section>
  );
}

/** A dark strip with one line and a button (their first banner's words, else the template's). */
function Strip() {
  const { c, links } = useShop();
  if (c.texts?.["strip/title"] === null) return null;
  const banner = c.store?.banners?.[0];
  return (
    <section className="bg-[var(--sh-dark)] text-white">
      <div className={cn(WRAP, "flex flex-col items-center justify-between gap-5 py-9 text-center @3xl:flex-row @3xl:text-left")}>
        <T k="strip/title" def={banner?.title ?? "Fresh stock every week. Order today."} as="h2" max={80} className={cn(head, "block text-[24px] leading-tight @3xl:text-[30px]")} />
        <a href={links.target(banner?.link ?? null) ?? links.products()} className={go("solid")}>
          <Icon name="bag" className="h-4 w-4" />
          <T k="strip/button" def={banner?.button ?? "Shop now"} max={24} />
        </a>
      </div>
    </section>
  );
}

/** White cards with the category, a line and "Shop now", its photo in the corner. */
function Categories() {
  const { store, links } = useShop();
  const cats = (store?.categories ?? []).slice(0, 6);
  return (
    <section className="bg-[var(--sh-soft)] py-16 @3xl:py-24">
      <div className={WRAP}>
        <Heading id="categories" def="Shop by category" />
        <div className="grid gap-5 @3xl:grid-cols-2 @5xl:grid-cols-3">
          {cats.map((cat) => (
            <a key={cat.slug} href={links.products({ category: cat.slug })} className="group relative flex min-h-[200px] overflow-hidden rounded-[var(--rz-r-md)] bg-white p-7 shadow-[0_10px_30px_-20px_rgb(0_0_0/0.25)]">
              <span className="relative z-10 flex flex-col">
                <span className={cn(head, "text-[22px]")}>{cat.name}</span>
                <span className="mt-1 text-[14px] text-[var(--sh-muted)]">{cat.count} products</span>
                <span className={cn(go("solid"), "mt-auto self-start")}>
                  Shop now <Icon name="arrow" className="h-3.5 w-3.5" />
                </span>
              </span>
              {cat.photoUrl ? <Photo src={cat.photoUrl} alt="" className="absolute -bottom-4 -right-4 h-40 w-40 rounded-full transition duration-500 group-hover:scale-105" /> : null}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Natural Nurture's founder block: a coloured panel with their story beside a photo. */
function Founder() {
  const { c, page } = useShop();
  return (
    <section className={cn(WRAP, "py-16 @3xl:py-24")}>
      <div className="grid overflow-hidden rounded-[var(--rz-r-lg)] @5xl:grid-cols-2">
        <div className="bz-solid flex flex-col justify-center bg-[var(--sh-accent)] p-8 text-[var(--sh-accent-ink)] @3xl:p-14">
          <T k="founder/kicker" def="Our story" className="block text-[13px] font-bold uppercase tracking-[0.14em] opacity-80" max={40} />
          <T k="founder/title" def={page?.shop.owner.name ? `Meet ${page.shop.owner.name}` : "Who we are"} as="h2" max={60} className={cn(head, "mt-3 block text-[30px] leading-tight @3xl:text-[40px]")} />
          <EditText path="about" value={c.about} as="p" multiline max={1500} className="mt-5 block whitespace-pre-line text-[16px] leading-relaxed opacity-90" placeholder="Tell customers about your shop" />
        </div>
        <SlotPhotoFill />
      </div>
    </section>
  );
}

function SlotPhotoFill() {
  const { c } = useShop();
  const pool = usePool();
  const placed = c.images?.about;
  return (
    <div className="relative min-h-[320px]">
      <Photo src={placed?.url ?? pool(2)} x={placed?.x} y={placed?.y} className="absolute inset-0 h-full w-full" />
      <EditPhoto slot="about" />
    </div>
  );
}

function Numbers() {
  const { c } = useShop();
  return (
    <section className="bg-[var(--sh-soft)] py-14">
      <dl className={cn(WRAP, "grid grid-cols-2 gap-8 text-center @5xl:grid-cols-4")}>
        {c.highlights.map((h, i) => (
          <div key={i}>
            <EditText path={`highlights.${i}.value`} value={h.value} as="dt" max={12} className={cn(head, "block text-[44px] leading-none text-[var(--sh-accent)]")} />
            <EditText path={`highlights.${i}.label`} value={h.label} as="dd" max={40} className="mt-2 block text-[14px] text-[var(--sh-muted)]" />
          </div>
        ))}
      </dl>
    </section>
  );
}

function Gallery() {
  const { c } = useShop();
  const photos = (c.galleryPhotos ?? []).filter((g) => g.url).slice(0, 4);
  return (
    <section className={cn(WRAP, "py-16 @3xl:py-24")}>
      <Heading id="gallery" def="From our shop" />
      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
        {photos.map((p) => (
          <Photo key={p.id} src={p.url} className="aspect-square w-full rounded-[var(--rz-r-md)]" />
        ))}
      </div>
    </section>
  );
}

/** Reviews either side of a pick of the day (one of their picks, with its price). */
function Reviews() {
  const { c, store, links } = useShop();
  const pick = store?.shelves?.featured?.[0] ?? store?.shelves?.popular?.[0] ?? null;
  const voices = c.testimonials.slice(0, pick ? 2 : 3);
  const Card = ({ i }: { i: number }) => {
    const t = c.testimonials[i];
    return (
      <figure className="flex flex-col items-center rounded-[var(--rz-r-md)] bg-white p-8 text-center shadow-[0_10px_30px_-20px_rgb(0_0_0/0.25)]">
        <p className="tracking-[0.2em] text-[#E8A317]">★★★★★</p>
        <EditText path={`testimonials.${i}.quote`} value={t.quote} as="blockquote" multiline max={400} className="mt-4 block text-[15px] leading-relaxed text-[var(--sh-muted)]" />
        <figcaption className="mt-5 flex items-center gap-3 text-[14px] font-semibold">
          {t.photoUrl ? <Photo src={t.photoUrl} alt="" className="h-10 w-10 rounded-full" /> : null}
          {t.name}
        </figcaption>
      </figure>
    );
  };
  return (
    <section className="bg-[var(--sh-soft)] py-16 @3xl:py-24">
      <div className={WRAP}>
        <Heading id="testimonials" def="Customers' reviews" />
        <div className={cn("grid items-center gap-5", pick ? "@5xl:grid-cols-[1fr_1.1fr_1fr]" : "@3xl:grid-cols-3")}>
          {voices[0] ? <Card i={0} /> : <span />}
          {pick ? (
            <a href={links.product(pick)} className="relative isolate flex min-h-[340px] flex-col items-center justify-end overflow-hidden rounded-[var(--rz-r-md)] p-8 text-center text-white">
              <Photo src={pick.photo?.url} alt="" className="absolute inset-0 -z-10 h-full w-full" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
              <T k="pick/title" def="Pick of the day" className={cn(head, "block text-[28px] leading-tight")} max={40} />
              <span className="mt-2 block text-[15px] text-white/85">{pick.title}</span>
              <span className="mt-1 block text-[18px] font-bold">{naira(pick.price)}</span>
              <span className={cn(go("solid"), "mt-5")}>
                Shop now <Icon name="arrow" className="h-3.5 w-3.5" />
              </span>
            </a>
          ) : null}
          {voices[1] ? <Card i={1} /> : null}
          {!pick && voices[2] ? <Card i={2} /> : null}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const { c } = useShop();
  return (
    <section className={cn(WRAP, "max-w-[860px] py-16 @3xl:py-24")}>
      <Heading id="faq" def="Questions" />
      <div className="space-y-3">
        {c.faq.map((f, i) => (
          <details key={i} className="group rounded-[var(--rz-r-md)] border border-[var(--sh-line)] px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16px] font-semibold">
              <EditText path={`faq.${i}.q`} value={f.q} max={120} />
              <Icon name="plus" className="h-4 w-4 shrink-0 text-[var(--sh-accent)] transition group-open:rotate-45" />
            </summary>
            <EditText path={`faq.${i}.a`} value={f.a} as="p" multiline max={600} className="mt-3 block whitespace-pre-line text-[15px] leading-relaxed text-[var(--sh-muted)]" />
          </details>
        ))}
      </div>
    </section>
  );
}

function Closing() {
  const { c, links } = useShop();
  const cta = c.cta!;
  return (
    <section className={cn(WRAP, "py-16 @3xl:py-24")}>
      <div className="flex flex-col items-start gap-6 rounded-[var(--rz-r-lg)] bg-[var(--sh-soft)] p-9 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:p-14">
        <div>
          <EditText path="cta.title" value={cta.title} as="h2" max={80} className={cn(title, "block")} />
          <EditText path="cta.text" value={cta.text} as="p" max={160} className="mt-3 block max-w-lg text-[var(--sh-muted)]" placeholder="Add a short line" />
        </div>
        <a href={links.products()} className={go("solid", "lg")}>
          <T k="cta/button" def="Shop now" max={24} />
        </a>
      </div>
    </section>
  );
}

/** Natural Nurture's three help boxes: questions, tracking an order, returns. */
function Help() {
  const { c, links } = useShop();
  const wa = c.contact.whatsapp;
  const intl = (n: string) => {
    const d = n.replace(/\D/g, "");
    return d.startsWith("0") ? `234${d.slice(1)}` : d;
  };
  const items = [
    { k: "questions", icon: "chat" as const, def: "Have questions?", sub: "We're happy to help you choose.", cta: wa ? "Chat with us" : null, href: wa ? `https://wa.me/${intl(wa)}` : null },
    { k: "track", icon: "truck" as const, def: "Track your order", sub: "See where your order is and get your delivery code.", cta: "Track an order", href: links.page("track") },
    { k: "returns", icon: "check" as const, def: "Returns & refunds", sub: "Not right? See how returns work.", cta: c.store?.policies?.returns ? "Read the policy" : null, href: c.store?.policies?.returns ? links.page("policies/returns") : null },
  ].filter((it) => it.href);
  if (!items.length) return null;
  return (
    <section className="border-t border-[var(--sh-line)] py-14">
      <ul className={cn(WRAP, "grid gap-8 @3xl:grid-cols-3")}>
        {items.map((it) => (
          <li key={it.k} className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--sh-soft)] text-[var(--sh-accent)]">
              <Icon name={it.icon} className="h-6 w-6" />
            </span>
            <span>
              <T k={`help/${it.k}`} def={it.def} as="h3" max={40} className={cn(head, "block text-[18px]")} />
              <T k={`help/${it.k}-text`} def={it.sub} as="p" max={100} className="mt-1 block text-[14px] text-[var(--sh-muted)]" />
              <a href={it.href!} {...(it.href!.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="mt-2 inline-block text-[13px] font-bold uppercase tracking-[0.06em] text-[var(--sh-accent)] hover:underline">
                {it.cta}
              </a>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Empty() {
  return (
    <section className={cn(WRAP, "py-20 text-center")}>
      <p className={title}>New products are on the way</p>
      <p className="mx-auto mt-3 max-w-md text-[var(--sh-muted)]">Add products on Rezlify and they appear here by themselves.</p>
    </section>
  );
}

/* ---------------------------------- footer --------------------------------- */

export function FreshFooter() {
  const { c, links, shopName, store } = useShop();
  const menu = (store?.menu ?? store?.categories ?? []).slice(0, 6);
  const policies = (Object.keys(POLICY_TITLES) as PolicyKey[]).filter((k) => c.store?.policies?.[k]);
  const socials = Object.entries(c.socials ?? {}).filter(([, v]) => v) as [string, string][];
  return (
    <footer className="bg-[var(--sh-dark)] text-white">
      <div className={cn(WRAP, "grid gap-10 py-14 @3xl:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
        <div>
          <p className={cn(head, "text-[24px]")}>{shopName}</p>
          <T k="footer/text" def={c.about?.trim().split("\n")[0]?.slice(0, 160) ?? null} as="p" max={160} className="mt-4 block max-w-xs text-[14px] italic leading-relaxed text-white/65" />
        </div>
        <Col name="Shop" items={[{ label: "Everything", href: links.products() }, ...menu.map((m) => ({ label: m.name, href: links.products({ category: m.slug }) }))]} />
        <Col name="Help" items={[{ label: "Track an order", href: links.page("track") }, ...policies.map((k) => ({ label: POLICY_TITLES[k], href: links.page(`policies/${k}`) }))]} />
        <Col
          name="Contact"
          items={[
            ...(c.contact.phone ? [{ label: c.contact.phone, href: `tel:${c.contact.phone}` }] : []),
            ...(c.contact.email ? [{ label: c.contact.email, href: `mailto:${c.contact.email}` }] : []),
            ...socials.map(([k, v]) => ({ label: k === "x" ? "X" : k[0].toUpperCase() + k.slice(1), href: v })),
          ]}
        />
      </div>
      <div className="border-t border-white/10">
        <div className={cn(WRAP, "flex flex-col gap-2 py-5 text-[13px] text-white/55 @2xl:flex-row @2xl:justify-between")}>
          <span>
            © {new Date().getFullYear()} {shopName}
          </span>
          <span className="flex items-center gap-1.5">
            <Icon name="shield" className="h-3.5 w-3.5" /> Payments protected by Rezlify
          </span>
        </div>
      </div>
    </footer>
  );
}

function Col({ name, items }: { name: string; items: { label: string; href: string }[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className={cn(head, "text-[17px]")}>{name}</p>
      <ul className="mt-4 space-y-2.5 text-[14px] text-white/75">
        {items.map((it) => (
          <li key={it.label}>
            <a href={it.href} {...(it.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="hover:text-white">
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
