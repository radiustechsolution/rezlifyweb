import type { PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { categoryHref, items, linkFor, safeUrl, text } from "../anchor/helpers";
import { Words } from "../hearth/Words";
import { Heading, Photo } from "./blocks";
import { SiteButton } from "./btn";
import { MenuTabs, type Dish } from "./FreshClient";
import { Icon, isIconKey } from "./icons";

/** More looks for categories, promo banners, text, prices, numbers and the menu. */

type Content = Record<string, unknown>;

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;

export function CategoryRows({ c, site }: { c: Content; site: PublishedSite }) {
  const tiles = items<{ name?: string; text?: string; photo?: string }>(c).filter((t) => t.name);
  return (
    <>
      <Heading title={text(c, "title", "Shop by category")} intro={text(c, "intro")} />
      <ul className="m-0 grid list-none p-0 md:grid-cols-2 md:gap-x-10">
        {tiles.map((t, i) => (
          <li key={i} className="anx-catrow an-rv">
            <a href={categoryHref(site, t.name ?? "")} className="flex items-center gap-4 py-4 no-underline">
              <Photo src={t.photo} label={t.name ?? "category"} quiet className="anx-thumb size-[68px] flex-none md:size-[76px]" />
              <span className="min-w-0 flex-1">
                <span className="an-big block text-[19px] leading-tight">{t.name}</span>
                {t.text && <span className="mt-0.5 block text-[14px] leading-snug" style={muted}>{t.text}</span>}
              </span>
              <span aria-hidden="true" className="anx-go flex size-10 flex-none items-center justify-center">→</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

type Banner = { title?: string; text?: string; label?: string; link?: string; photo?: string; btnIcon?: string; btnStyle?: string };

export function PromoStack({ c, site }: { c: Content; site: PublishedSite }) {
  const banners = items<Banner>(c).filter((b) => b.title);
  return (
    <div className={cn("anx-stack", banners.length === 2 && "anx-two", banners.length > 2 && "anx-many")}>
      {banners.map((b, i) => {
        const photo = safeUrl(b.photo);
        const solid = !photo && i % 3 === 1;
        const look = photo ? { color: "#fff" } : solid ? accentBg : { background: "var(--an-card2)", color: "var(--an-tx)" };
        const button = photo ? { background: "#fff", color: "#1c1b19" } : solid ? { background: "var(--an-bg)", color: "var(--an-tx)" } : accentBg;
        return (
          <div key={i} className={cn("anx-promo anx-round an-rv", i === 0 && "anx-first", photo && "anx-dark")} style={look}>
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" loading="lazy" />
            )}
            <h3 className={cn("an-big m-0 leading-[1.08]", i === 0 ? "text-[clamp(28px,3.4vw,42px)]" : "text-[clamp(22px,2.2vw,28px)]")}>{b.title}</h3>
            {b.text && <p className="m-0 max-w-[420px] text-[15px] leading-[1.5] opacity-90">{b.text}</p>}
            <SiteButton site={site} c={b as Record<string, unknown>} labelKey="label" fallbackLabel="Shop now" fallbackHref={linkFor(site, b.link)} className="anx-btn mt-1 min-h-11 px-5 text-sm font-bold" filled={button} outline={{ borderColor: "currentColor" }} />
          </div>
        );
      })}
    </div>
  );
}

export function TextColumns({ c }: { c: Content }) {
  const title = text(c, "title").trim();
  return (
    <div className={cn("an-rv grid gap-4 border-t pt-8 md:pt-10", title && "md:grid-cols-[4fr_7fr] md:gap-14")} style={{ borderColor: "var(--an-line)" }}>
      {title && (
        <h2 className="an-big m-0 text-[clamp(28px,4vw,44px)] leading-[1.08]">
          <Words c={c} k="title" />
        </h2>
      )}
      <p className="m-0 max-w-[720px] whitespace-pre-line text-[16px] leading-[1.75] md:text-[18px]">
        <Words c={c} k="text" />
      </p>
    </div>
  );
}

type Service = { name?: string; text?: string; price?: string };

export function PricingPhoto({ c, bookHref }: { c: Content; bookHref: (service?: string) => string }) {
  const rows = items<Service>(c);
  const photo = safeUrl(c.photo);
  return (
    <>
      <Heading title={text(c, "title", "What we do")} intro={text(c, "intro")} />
      <div className={cn("grid gap-4", photo ? "md:grid-cols-[5fr_7fr] md:gap-10" : "max-w-[820px]")}>
        {photo && (
          <div className="anx-side anx-round an-rv">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" loading="lazy" />
          </div>
        )}
        <div>
          <ul className="m-0 list-none p-0">
            {rows.map((r, i) => (
              <li key={i} className="anx-priceline an-rv flex items-start justify-between gap-5 py-5">
                <div className="min-w-0">
                  <h3 className="an-big m-0 text-[19px] leading-tight md:text-[21px]">{r.name}</h3>
                  {r.text && <p className="m-0 mt-1 text-[14px] leading-[1.55]" style={muted}>{r.text}</p>}
                </div>
                {r.price && <strong className="shrink-0 text-[17px] md:text-[19px]" style={act}>{r.price}</strong>}
              </li>
            ))}
          </ul>
          <a href={bookHref()} className="anx-btn mt-6 inline-flex min-h-12 items-center px-7 text-[15px] font-bold no-underline" style={accentBg}>{text(c, "buttonLabel").trim() || "Book now"}</a>
        </div>
      </div>
    </>
  );
}

export function PricingOpen({ c, bookHref }: { c: Content; bookHref: (service?: string) => string }) {
  return (
    <div className="mx-auto max-w-[780px]">
      <Heading title={text(c, "title", "What we do")} intro={text(c, "intro")} center />
      {items<Service>(c).map((r, i) => (
        <details key={i} className="anx-card anx-fold an-rv mb-3" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 md:gap-4 md:px-6 md:py-5">
            <span className="an-big min-w-0 flex-1 text-[17px] leading-tight md:text-[20px]">{r.name}</span>
            {r.price && <strong className="shrink-0 text-[15px] md:text-[17px]" style={act}>{r.price}</strong>}
            <span aria-hidden="true" className="anx-go anx-turn flex size-9 flex-none items-center justify-center text-[20px] leading-none">+</span>
          </summary>
          <div className="flex flex-col gap-4 px-4 pb-5 md:flex-row md:items-end md:justify-between md:px-6">
            <p className="m-0 max-w-[460px] text-[15px] leading-[1.6]" style={muted}>{r.text}</p>
            <a href={bookHref(r.name)} className="anx-btn flex min-h-11 flex-none items-center justify-center px-6 text-[14px] font-bold no-underline" style={accentBg}>Book</a>
          </div>
        </details>
      ))}
    </div>
  );
}

type Point = { value?: string; label?: string; icon?: string };

export function NumbersBeside({ c }: { c: Content }) {
  const title = text(c, "title").trim();
  const intro = text(c, "intro").trim();
  const head = Boolean(title || intro);
  return (
    <div className={cn("an-rv grid items-center gap-6", head && "md:grid-cols-[5fr_7fr] md:gap-14")}>
      {head && (
        <div>
          {title && <h2 className="an-big m-0 text-[clamp(28px,4vw,44px)] leading-[1.08]">{title}</h2>}
          {intro && <p className="m-0 mt-3 max-w-[420px] text-[15px] leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
        </div>
      )}
      <div className="anx-quad">
        {items<Point>(c).map((p, i) => (
          <div key={i} className="min-w-0 px-4 py-5 md:px-8 md:py-7">
            {isIconKey(p.icon) && <span className="mb-2 block" style={act}><Icon name={p.icon} /></span>}
            <strong className="an-big block break-words text-[clamp(28px,4.4vw,52px)] leading-[1.05]">{p.value}</strong>
            <span className="mt-1 block text-[14px] leading-snug md:text-[15px]" style={muted}>{p.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NumbersBand({ c }: { c: Content }) {
  const points = items<Point>(c);
  const title = text(c, "title").trim();
  const intro = text(c, "intro").trim();
  return (
    <div className="anx-round an-rv px-4 py-8 text-center md:px-11 md:py-12" style={accentBg}>
      {title && <h2 className="an-big m-0 text-[clamp(26px,3.4vw,36px)] leading-[1.1]" style={{ color: "inherit" }}>{title}</h2>}
      {intro && <p className="mx-auto mb-0 mt-3 max-w-[520px] text-[15px] leading-[1.6] opacity-90">{intro}</p>}
      <div className={cn("anx-nums", (title || intro) && "mt-7 md:mt-9")} style={{ "--anx-n": Math.min(points.length, 4) } as React.CSSProperties}>
        {points.map((p, i) => (
          <div key={i} className="min-w-0 px-3">
            {isIconKey(p.icon) && <span className="mb-2 flex justify-center"><Icon name={p.icon} /></span>}
            <strong className="an-big block break-words text-[clamp(28px,4vw,46px)] leading-[1.1]">{p.value}</strong>
            <span className="mt-1 block text-[14px] leading-snug opacity-90 md:text-[15px]">{p.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

type Row = { group?: string; name?: string; text?: string; price?: string; photo?: string };

/** Dishes with their order link, gathered under their group headings in the order the owner wrote them. */
function menuSets(c: Content, orderHref: (dish: string) => string): { group: string; dishes: Dish[] }[] {
  // The owner can blank the button's words to take it off.
  const label = text(c, "orderLabel").trim();
  const out: { group: string; dishes: Dish[] }[] = [];
  for (const d of items<Row>(c)) {
    const group = typeof d.group === "string" ? d.group.trim() : "";
    const dish: Dish = { name: d.name ?? "", text: d.text ?? "", price: d.price ?? "", photo: safeUrl(d.photo) ?? "", order: label && d.name ? { label, href: orderHref(d.name) } : null };
    const found = out.find((s) => s.group === group);
    if (found) found.dishes.push(dish);
    else out.push({ group, dishes: [dish] });
  }
  return out;
}

const Fork = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 3c-2 2-3 5-3 8h3v10" />
  </svg>
);

export function MenuThumbs({ c, orderHref }: { c: Content; orderHref: (dish: string) => string }) {
  return (
    <>
      <Heading title={text(c, "title", "The menu")} intro={text(c, "intro")} />
      <div className="flex flex-col gap-9 md:gap-12">
        {menuSets(c, orderHref).map((set, n) => (
          <div key={n} className="an-rv">
            {set.group && <h3 className="an-big mb-4 mt-0 text-[24px] leading-none md:text-[30px]" style={act}>{set.group}</h3>}
            <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2 md:gap-4">
              {set.dishes.map((d, i) => (
                <li key={i} className="anx-card flex items-center gap-4 p-3">
                  {d.photo ? (
                    <Photo src={d.photo} label={d.name} className="anx-thumb size-[76px] flex-none md:size-24" />
                  ) : (
                    <span className="anx-thumb anx-blank flex size-[76px] flex-none items-center justify-center md:size-24"><Fork /></span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-0.5 md:flex-row md:items-baseline md:justify-between md:gap-3">
                      <h4 className="an-big m-0 text-[17px] leading-tight">{d.name}</h4>
                      {d.price && <strong className="shrink-0 text-[15px]" style={act}>{d.price}</strong>}
                    </div>
                    {d.text && <p className="m-0 mt-1 text-[14px] leading-[1.5]" style={muted}>{d.text}</p>}
                    {d.order && <a href={d.order.href} className="anx-btn mt-2 inline-flex min-h-10 items-center px-4 text-[13px] font-bold no-underline" style={accentBg}>{d.order.label}</a>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

export function MenuByGroup({ c, orderHref }: { c: Content; orderHref: (dish: string) => string }) {
  return (
    <>
      <Heading title={text(c, "title", "The menu")} intro={text(c, "intro")} center />
      <MenuTabs sets={menuSets(c, orderHref)} />
    </>
  );
}
