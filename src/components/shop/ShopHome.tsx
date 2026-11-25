"use client";

import { Editable, EditText } from "@/components/sites/SectionEdit";
import { Icon } from "@/components/store/kit";
import type { SiteSection, StoreShelf } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { btn, head, naira, Photo, ProductCard, SlotPhoto, T, useLabel, useShop, WRAP } from "./ShopApp";

/**
 * The home page of a shop template (Atelier): a big editorial top, then the owner's sections in
 * their order (shelves of products, categories, their own sections, story, reviews, questions).
 * Empty sections never show.
 */

const SHELF_WORDS: Record<StoreShelf, { kicker: string; title: string }> = {
  new: { kicker: "Just in", title: "New arrivals" },
  featured: { kicker: "Our picks", title: "Pieces we love" },
  hot: { kicker: "Everyone's asking", title: "Most wanted" },
  popular: { kicker: "Best sellers", title: "Customer favourites" },
  deals: { kicker: "Good prices", title: "Under {price}" },
  buynow: { kicker: "Ready to go", title: "Buy it now" },
};

const SHELVES: StoreShelf[] = ["new", "featured", "hot", "popular", "deals", "buynow"];

export function ShopHome() {
  const { c, store } = useShop();
  const on = c.sections.filter((s) => s.on).map((s) => s.key);
  const empty = !store?.total;

  return (
    <>
      <Editable k="top" fixed>
        <Hero />
      </Editable>
      <Promise />
      {empty ? <Empty /> : null}
      {on.map((k) => (
        <Editable key={k} k={k}>
          <Section k={k} />
        </Editable>
      ))}
    </>
  );
}

function Section({ k }: { k: SiteSection }) {
  const { store, c } = useShop();
  if ((SHELVES as string[]).includes(k)) {
    const items = store?.shelves?.[k as StoreShelf] ?? [];
    return items.length ? <Shelf k={k as StoreShelf} items={items} /> : null;
  }
  if (k.startsWith("col:")) {
    const id = k.slice(4);
    const col = c.collections?.find((x) => x.id === id);
    const items = store?.collections?.[id] ?? [];
    return col && items.length ? <Collection id={id} title={col.title} text={col.text} items={items} /> : null;
  }
  switch (k) {
    case "categories":
      return (store?.categories?.length ?? 0) > 0 ? <Categories /> : null;
    case "about":
      return c.about?.trim() ? <Story /> : null;
    case "highlights":
      return c.highlights.length ? <Numbers /> : null;
    case "gallery":
      return (c.galleryPhotos ?? []).some((g) => g.url) ? <Lookbook /> : null;
    case "testimonials":
      return c.testimonials.length ? <Voices /> : null;
    case "faq":
      return c.faq.length ? <Faq /> : null;
    case "cta":
      return c.cta?.title ? <Closing /> : null;
    default:
      return null;
  }
}

/* ----------------------------------- top ----------------------------------- */

function Hero() {
  const { c, links, shopName } = useShop();
  const label = useLabel();
  return (
    <section className={cn(WRAP, "grid items-stretch gap-8 pt-6 @3xl:pt-8 @5xl:grid-cols-2 @5xl:gap-10")}>
      <SlotPhoto slot="hero" fallback={0} className="h-[460px] w-full rounded-[var(--rz-r-lg)] @3xl:h-[680px]" />
      <div className="flex flex-col justify-center pb-6 @5xl:px-6 @5xl:py-12">
        <T k="hero/kicker" def="The new collection" className={cn(label, "block text-[var(--sh-muted)]")} max={40} />
        <h1 className={cn(head, "mt-6 break-words text-[clamp(48px,11cqw,104px)] leading-[0.92] tracking-[-0.01em] @5xl:text-[clamp(56px,6.5cqw,104px)]")}>
          <EditText path="headline" value={c.headline?.trim() || shopName} max={80} />
        </h1>
        <T
          k="hero/intro"
          def={c.about?.trim().split("\n")[0]?.slice(0, 200) ?? "Pieces chosen with care. Order online, pay safely and get it delivered."}
          as="p"
          max={240}
          className="mt-7 block max-w-md text-[17px] leading-[1.7] text-[var(--sh-muted)] @3xl:text-[18px]"
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={links.products()} className={btn("outline")}>
            <T k="hero/button" def="Shop the collection" max={30} />
          </a>
        </div>
      </div>
    </section>
  );
}

/** Delivery, returns, safe payment: one quiet line of promises under the top. */
function Promise() {
  const { c } = useShop();
  const label = useLabel();
  const items = [
    { k: "delivery", icon: "truck" as const, def: "Delivery across Nigeria" },
    { k: "returns", icon: "check" as const, def: c.store?.policies?.returns ? "Easy returns" : null },
    { k: "secure", icon: "shield" as const, def: "Payment held by Rezlify until it arrives" },
    { k: "chat", icon: "whatsapp" as const, def: c.contact.whatsapp ? "Questions? Chat on WhatsApp" : null },
  ];
  return (
    <div className={cn(WRAP, "mt-16 @3xl:mt-20")}>
      <ul className={cn(label, "grid gap-5 border-y border-[var(--sh-line)] py-7 text-[11px] @2xl:grid-cols-2 @5xl:grid-cols-4")}>
        {items.map((it) =>
          it.def || c.texts?.[`promise/${it.k}`] ? (
            <li key={it.k} className="flex items-center gap-3">
              <Icon name={it.icon} className="h-5 w-5 shrink-0 text-[var(--sh-muted)]" />
              <T k={`promise/${it.k}`} def={it.def} max={50} />
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}

/* ---------------------------------- shelves -------------------------------- */

function SectionHead({ id, kicker, title, more, center }: { id: string; kicker: string; title: string; more?: string | null; center?: boolean }) {
  const label = useLabel();
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-4 @3xl:mb-14", center && "justify-center text-center")}>
      <div>
        <T k={`${id}/kicker`} def={kicker} className={cn(label, "block text-[var(--sh-muted)]")} max={40} />
        <T k={`${id}/title`} def={title} as="h2" max={60} className={cn(head, "mt-3 block text-[44px] leading-none @3xl:text-[64px]")} />
      </div>
      {more ? (
        <a href={more} className={cn(label, "border-b border-current pb-1 hover:opacity-70")}>
          View all
        </a>
      ) : null}
    </div>
  );
}

function Shelf({ k, items }: { k: StoreShelf; items: ListingSummary[] }) {
  const { links, store } = useShop();
  const words = SHELF_WORDS[k];
  const title = words.title.replace("{price}", store?.dealsUnder ? naira(store.dealsUnder * 100) : "a little");
  const more =
    k === "deals" ? links.products({ sort: "price_asc" }) : k === "buynow" ? links.products({ buy_now: "1" }) : k === "hot" || k === "popular" ? links.products({ sort: k === "hot" ? "hot" : "popular" }) : links.products();
  return (
    <section className={cn(WRAP, "pt-24 @3xl:pt-36")}>
      <SectionHead id={k} kicker={words.kicker} title={title} more={more} />
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 @3xl:gap-x-8 @5xl:grid-cols-4">
        {items.slice(0, 8).map((l, i) => (
          <ProductCard key={l.id} item={l} number={k === "new" ? i + 1 : undefined} />
        ))}
      </div>
    </section>
  );
}

function Collection({ id, title, text, items }: { id: string; title: string; text: string | null; items: ListingSummary[] }) {
  const { links } = useShop();
  return (
    <section className={cn(WRAP, "pt-24 @3xl:pt-36")}>
      <div className="mb-10 @3xl:mb-14">
        <h2 className={cn(head, "text-[44px] leading-none @3xl:text-[64px]")}>{title}</h2>
        {text ? <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-[var(--sh-muted)]">{text}</p> : null}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 @3xl:gap-x-8 @5xl:grid-cols-4">
        {items.slice(0, 8).map((l) => (
          <ProductCard key={l.id} item={l} />
        ))}
      </div>
      {items.length > 8 ? (
        <div className="mt-12 text-center">
          <a href={links.products()} className={btn("outline", "md")} data-col={id}>
            View all
          </a>
        </div>
      ) : null}
    </section>
  );
}

/* -------------------------------- categories ------------------------------- */

function Categories() {
  const { store, links } = useShop();
  const label = useLabel();
  const cats = (store?.categories ?? []).slice(0, 6);
  const three = cats.length >= 3 && cats.length % 3 === 0;
  return (
    <section className={cn(WRAP, "pt-24 @3xl:pt-36")}>
      <SectionHead id="categories" kicker="Shop by" title="Collections" center />
      <div className={cn("grid gap-4 @3xl:gap-6", three ? "@3xl:grid-cols-3" : "grid-cols-2 @5xl:grid-cols-4")}>
        {cats.map((cat) => (
          <a key={cat.slug} href={links.products({ category: cat.slug })} className="group relative block overflow-hidden rounded-[var(--rz-r-md)]">
            <Photo src={cat.photoUrl} alt="" className={cn("w-full transition duration-700 group-hover:scale-[1.04]", three ? "aspect-[3/4]" : "aspect-[4/5]")} />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
            <span className="absolute inset-x-0 bottom-0 p-5 text-white @3xl:p-7">
              <span className={cn(head, "block text-[28px] leading-none @3xl:text-[36px]")}>{cat.name}</span>
              <span className={cn(label, "mt-2 block text-[10px] text-white/80")}>{cat.count} pieces</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------- story ---------------------------------- */

function Story() {
  const { c, page } = useShop();
  const label = useLabel();
  return (
    <section className="mt-24 bg-[var(--sh-dark)] text-[var(--sh-dark-ink)] @3xl:mt-36">
      <div className={cn(WRAP, "grid items-center gap-12 py-20 @3xl:py-0 @5xl:grid-cols-2 @5xl:gap-16")}>
        <div className="@3xl:py-32">
          <T k="story/kicker" def="Our story" className={cn(label, "block text-[var(--sh-dark-muted)]")} max={40} />
          <EditText path="about" value={c.about} as="p" multiline max={1500} className={cn(head, "mt-7 block whitespace-pre-line text-[30px] leading-[1.2] @3xl:text-[40px]")} placeholder="Tell customers about your shop" />
          <T k="story/name" def={page?.shop.owner.name ? `${page.shop.owner.name}, founder` : null} as="p" max={60} className={cn(label, "mt-7 block text-[var(--sh-dark-muted)]")} />
        </div>
        <SlotPhoto slot="about" fallback={2} className="aspect-[4/5] w-full rounded-[var(--rz-r-lg)]" />
      </div>
    </section>
  );
}

function Numbers() {
  const { c } = useShop();
  const label = useLabel();
  return (
    <section className={cn(WRAP, "pt-24 @3xl:pt-36")}>
      <dl className="grid grid-cols-2 gap-8 @5xl:grid-cols-4">
        {c.highlights.map((h, i) => (
          <div key={i} className="border-t border-[var(--sh-line)] pt-6">
            <EditText path={`highlights.${i}.value`} value={h.value} as="dt" max={12} className={cn(head, "block text-[56px] leading-none")} />
            <EditText path={`highlights.${i}.label`} value={h.label} as="dd" max={40} className={cn(label, "mt-3 block text-[11px] text-[var(--sh-muted)]")} />
          </div>
        ))}
      </dl>
    </section>
  );
}

/* --------------------------------- lookbook -------------------------------- */

function Lookbook() {
  const { c } = useShop();
  const photos = (c.galleryPhotos ?? []).filter((g) => g.url).slice(0, 5);
  return (
    <section className={cn(WRAP, "pt-24 @3xl:pt-36")}>
      <SectionHead id="gallery" kicker="Lookbook" title="Worn and loved" />
      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-3 @3xl:grid-rows-[300px_300px] @3xl:gap-6">
        {photos.map((p, i) => (
          <Photo key={p.id} src={p.url} className={cn("w-full rounded-[var(--rz-r-md)]", i === 0 ? "col-span-2 aspect-[4/3] @3xl:col-span-1 @3xl:row-span-2 @3xl:aspect-auto @3xl:h-full" : "aspect-square @3xl:aspect-auto @3xl:h-full")} />
        ))}
      </div>
    </section>
  );
}

/* --------------------------------- voices ---------------------------------- */

function Voices() {
  const { c } = useShop();
  const label = useLabel();
  return (
    <section className={cn(WRAP, "pt-24 @3xl:pt-36")}>
      <SectionHead id="testimonials" kicker="Kind words" title="From our customers" center />
      <div className="grid gap-10 @3xl:grid-cols-3 @3xl:gap-12">
        {c.testimonials.slice(0, 3).map((t, i) => (
          <figure key={i} className="text-center">
            <EditText path={`testimonials.${i}.quote`} value={t.quote} as="blockquote" multiline max={400} className={cn(head, "block text-[24px] leading-[1.35]")} />
            <figcaption className={cn(label, "mt-6 text-[11px] text-[var(--sh-muted)]")}>
              {t.name}
              {t.role ? ` · ${t.role}` : ""}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------- faq ----------------------------------- */

function Faq() {
  const { c } = useShop();
  return (
    <section className={cn(WRAP, "max-w-[880px] pt-24 @3xl:pt-36")}>
      <SectionHead id="faq" kicker="Good to know" title="Questions" center />
      <div className="divide-y divide-[var(--sh-line)] border-y border-[var(--sh-line)]">
        {c.faq.map((f, i) => (
          <details key={i} className="group py-6">
            <summary className={cn(head, "flex cursor-pointer list-none items-start justify-between gap-6 text-[24px] leading-tight")}>
              <EditText path={`faq.${i}.q`} value={f.q} max={120} />
              <span className="mt-1 text-[28px] leading-none text-[var(--sh-muted)] transition group-open:rotate-45">+</span>
            </summary>
            <EditText path={`faq.${i}.a`} value={f.a} as="p" multiline max={600} className="mt-4 block whitespace-pre-line text-[16px] leading-relaxed text-[var(--sh-muted)]" />
          </details>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------- closing --------------------------------- */

function Closing() {
  const { c, links } = useShop();
  const cta = c.cta!;
  return (
    <section className={cn(WRAP, "pt-24 text-center @3xl:pt-36")}>
      <EditText path="cta.title" value={cta.title} as="h2" max={80} className={cn(head, "mx-auto block max-w-3xl text-[44px] leading-[1] @3xl:text-[72px]")} />
      <EditText path="cta.text" value={cta.text} as="p" max={160} className="mx-auto mt-6 block max-w-lg text-[17px] leading-relaxed text-[var(--sh-muted)]" placeholder="Add a short line" />
      <a href={links.products()} className={cn(btn("solid"), "mt-10")}>
        <T k="cta/button" def="Shop now" max={24} />
      </a>
    </section>
  );
}

function Empty() {
  return (
    <section className={cn(WRAP, "pt-24 text-center")}>
      <p className={cn(head, "text-[36px]")}>New pieces are on the way</p>
      <p className="mx-auto mt-3 max-w-md text-[var(--sh-muted)]">Add products on Rezlify and they appear here by themselves.</p>
    </section>
  );
}
