import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { items, safeUrl, text } from "../anchor/helpers";
import { Icon, isIconKey } from "./icons";
import { SiteButton } from "./btn";
import { bandEdge } from "./band";

/**
 * Sections that Market and Studio share, each in more than one look. The owner picks the look (the
 * section's "variant"); anything unknown falls back to the first look. Colours come from the --an-* variables.
 */

type Content = Record<string, unknown>;

const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const cardStyle = { background: "var(--an-card)", ...lineBorder } as const;

export function Photo({ src, label, className, quiet }: { src?: unknown; label: string; className?: string; quiet?: boolean }) {
  const url = safeUrl(src);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" /> : quiet ? null : <span>Photo</span>}
    </div>
  );
}

export function Heading({ title, intro, center }: { title: string; intro?: string; center?: boolean }) {
  return (
    <div className={cn("an-rv mb-5 flex flex-col gap-2 md:mb-9", center ? "items-center text-center" : "md:flex-row md:items-end md:justify-between md:gap-8")}>
      <h2 className="an-big m-0 text-[clamp(30px,5vw,56px)] leading-[1.04]">{title}</h2>
      {intro && <p className="m-0 max-w-[420px] text-[15px] leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
    </div>
  );
}

/* ---------------------------------- steps --------------------------------- */

/** The icon colour the owner chose for a section, when there is one. */
const iconTone = (c: Content): string | undefined => (typeof c.iconColor === "string" && /^#[0-9a-fA-F]{6}$/.test(c.iconColor) ? c.iconColor : undefined);
/** White or near-black words, whichever reads better on this colour. */
const onTone = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "#1c1b19" : "#ffffff";
};


export function Steps({ c, variant, badge, fallback }: { c: Content; variant: string; badge: string; fallback: string }) {
  const steps = items<{ title?: string; text?: string; icon?: string }>(c);
  const title = text(c, "title", fallback);
  const tone = iconTone(c);
  const badgeStyle = tone ? { background: tone, color: onTone(tone) } : accentBg;
  const mark = (s: { icon?: string }, i: number) => (isIconKey(s.icon) ? <Icon name={s.icon} /> : i + 1);

  if (variant === "list") {
    return (
      <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-12">
        <div><Heading title={title} /></div>
        <ol className="m-0 list-none p-0">
          {steps.map((s, i) => (
            <li key={i} className="an-rv relative flex gap-4 pb-7 last:pb-0">
              {i < steps.length - 1 && <span aria-hidden="true" className="absolute left-5 top-11 h-[calc(100%-2.75rem)] w-px" style={{ background: "var(--an-line)" }} />}
              <span className={cn("flex size-10 shrink-0 items-center justify-center text-base font-extrabold", badge)} style={badgeStyle}>{mark(s, i)}</span>
              <div className="pt-1">
                <h3 className="an-big m-0 text-[22px] leading-tight">{s.title}</h3>
                <p className="mb-0 mt-1.5 text-[15px] leading-[1.6]" style={muted}>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <>
      <Heading title={title} />
      <div className="grid gap-3 md:grid-cols-4 md:gap-5">
        {steps.map((s, i) => (
          <div key={i} className="an-rv rounded-[18px] border p-5 md:p-6" style={cardStyle}>
            <span className={cn("flex size-10 items-center justify-center text-base font-extrabold", badge)} style={badgeStyle}>{mark(s, i)}</span>
            <h3 className="an-big mb-0 mt-4 text-[22px] leading-tight">{s.title}</h3>
            <p className="mb-0 mt-2 text-[15px] leading-[1.6]" style={muted}>{s.text}</p>
          </div>
        ))}
      </div>
    </>
  );
}

/* --------------------------------- reviews -------------------------------- */

type Review = { name?: string; text?: string; role?: string };

const Stars = ({ color }: { color?: string }) => <span aria-hidden="true" className="text-lg tracking-widest" style={{ color: color ?? "var(--an-act)" }}>★★★★★</span>;

export function Reviews({ c, variant, fallback }: { c: Content; variant: string; fallback: string }) {
  const list = items<Review>(c);
  const head = <Heading title={text(c, "title", fallback)} intro={text(c, "intro")} />;

  if (variant === "spotlight" && list.length > 0) {
    const [first, ...rest] = list;
    return (
      <>
        {head}
        <figure className="an-rv m-0 flex flex-col gap-5 rounded-[24px] border p-6 md:p-10" style={cardStyle}>
          <Stars color={iconTone(c)} />
          <blockquote className="an-big m-0 text-[clamp(22px,3.4vw,38px)] leading-[1.2]">{first.text}</blockquote>
          <figcaption className="text-[15px]">
            <strong>{first.name}</strong>
            {first.role && <span style={muted}> · {first.role}</span>}
          </figcaption>
        </figure>
        {rest.length > 0 && (
          <div className="mt-3 grid gap-3 md:mt-5 md:grid-cols-2 md:gap-5">
            {rest.map((r, i) => (
              <figure key={i} className="an-rv m-0 flex flex-col gap-3 rounded-[18px] border p-5" style={cardStyle}>
                <blockquote className="m-0 text-[15px] leading-[1.6]">{r.text}</blockquote>
                <figcaption className="text-[14px]">
                  <strong>{r.name}</strong>
                  {r.role && <span style={muted}> · {r.role}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {head}
      <div className="grid gap-3 md:grid-cols-3 md:gap-5">
        {list.map((r, i) => (
          <figure key={i} className="an-rv m-0 flex flex-col gap-4 rounded-[18px] border p-5 md:p-6" style={cardStyle}>
            <Stars color={iconTone(c)} />
            <blockquote className="m-0 text-[16px] leading-[1.6]">{r.text}</blockquote>
            <figcaption className="mt-auto text-[14px]">
              <strong>{r.name}</strong>
              {r.role && <span style={muted}> · {r.role}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

/* ----------------------------------- faq ---------------------------------- */

export function Faq({ c, variant, fallback }: { c: Content; variant: string; fallback: string }) {
  const faqs = items<{ q?: string; a?: string }>(c);
  const rows = (
    <div className={cn("flex flex-col gap-3", variant === "stacked" && "mx-auto w-full max-w-[820px]")}>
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
  );

  if (variant === "stacked") {
    return (
      <>
        <Heading title={text(c, "title", fallback)} center />
        {rows}
      </>
    );
  }

  return (
    <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-12">
      <div><Heading title={text(c, "title", fallback)} /></div>
      {rows}
    </div>
  );
}

/* ---------------------------------- stats --------------------------------- */

export function Stats({ c, variant }: { c: Content; variant: string }) {
  const points = items<{ value?: string; label?: string; icon?: string }>(c);
  const iconColor = iconTone(c) ?? "var(--an-act)";

  if (variant === "big") {
    return (
      <div className="an-rv grid grid-cols-2 gap-x-4 gap-y-8 border-y py-8 md:grid-cols-4 md:py-12" style={lineBorder}>
        {points.map((p, i) => (
          <div key={i} className="flex flex-col items-center text-center">
            {isIconKey(p.icon) && <span className="mb-3 block" style={{ color: iconColor }}><Icon name={p.icon} size={30} /></span>}
            <strong className="an-big block text-[clamp(30px,5vw,56px)] leading-none" style={{ color: "var(--an-act)" }}>{p.value}</strong>
            <span className="mt-2 block text-[14px] leading-snug md:text-[15px]" style={muted}>{p.label}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="an-rv grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {points.map((p, i) => (
        <div key={i} className="rounded-[16px] border p-4 md:p-5" style={cardStyle}>
          {isIconKey(p.icon) && <span className="mb-2.5 block" style={{ color: iconColor }}><Icon name={p.icon} /></span>}
          <strong className="block text-base md:text-lg">{p.value}</strong>
          <span className="mt-1 block text-[13px] leading-snug md:text-[14px]" style={muted}>{p.label}</span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- gallery -------------------------------- */

export function Gallery({ c, variant, card, label, fallback }: { c: Content; variant: string; card: string; label: string; fallback: string }) {
  const photos = Array.isArray(c.photos) ? (c.photos as unknown[]) : [];
  const head = <Heading title={text(c, "title", fallback)} intro={text(c, "intro")} />;

  if (variant === "mosaic") {
    const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null, null];
    return (
      <>
        {head}
        <div className="grid auto-rows-[130px] grid-cols-2 gap-2.5 md:auto-rows-[210px] md:grid-cols-4 md:gap-4">
          {shown.map((p, i) => (
            <Photo key={i} src={p} label={label} className={cn(card, "h-full rounded-[16px] md:rounded-[22px]", i === 0 && "col-span-2 row-span-2")} />
          ))}
        </div>
      </>
    );
  }

  if (variant === "lookbook") {
    // Tall and short pictures side by side, like a magazine spread.
    const looks = photos.length ? photos.slice(0, 8) : [null, null, null, null, null, null];
    const shape = ["aspect-[3/4]", "aspect-square", "aspect-[4/5]", "aspect-[3/4]", "aspect-[4/5]", "aspect-square", "aspect-[3/4]", "aspect-[4/5]"];
    return (
      <>
        {head}
        <div className="columns-2 gap-2.5 md:columns-3 md:gap-4">
          {looks.map((p, i) => (
            <Photo key={i} src={p} label={label} className={cn(card, "mb-2.5 w-full break-inside-avoid rounded-[16px] md:mb-4 md:rounded-[22px]", shape[i % shape.length])} />
          ))}
        </div>
      </>
    );
  }

  const shown = photos.length ? photos.slice(0, 8) : [null, null, null, null];
  return (
    <>
      {head}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
        {shown.map((p, i) => (
          <Photo key={i} src={p} label={label} className={cn(card, "h-[160px] rounded-[16px] md:h-[300px] md:rounded-[22px]")} />
        ))}
      </div>
    </>
  );
}

/* ----------------------------------- cta ---------------------------------- */

export function Cta({ site, c, variant, href, fallbackTitle, fallbackLabel }: { site: PublishedSite; c: Content; variant: string; href: string; fallbackTitle: string; fallbackLabel: string }) {
  const edge = bandEdge(c);
  if (variant === "centered") {
    const inner = (
      <>
        <h2 className="an-big m-0 max-w-[760px] text-[clamp(28px,5vw,56px)] leading-[1.04]">{text(c, "title", fallbackTitle)}</h2>
        {text(c, "text") && <p className="m-0 max-w-[520px] text-[16px] leading-[1.6] md:text-lg" style={muted}>{text(c, "text")}</p>}
        <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel={fallbackLabel} fallbackHref={href} className="min-h-[56px] rounded-full px-9 text-[16px] font-extrabold" filled={accentBg} />
      </>
    );
    return edge ? (
      <div className="an-rv an-bleed" style={{ background: "var(--an-card2)" }}>
        <div className="mx-auto flex w-full max-w-[1232px] flex-col items-center gap-5 px-3 py-12 text-center md:px-6 md:py-20">{inner}</div>
      </div>
    ) : (
      <div className="an-rv flex flex-col items-center gap-5 rounded-[26px] border px-6 py-12 text-center md:py-20" style={cardStyle}>{inner}</div>
    );
  }

  const words = (
    <div>
      <h2 className="an-big m-0 text-[clamp(28px,5vw,52px)] leading-[1.04]">{text(c, "title", fallbackTitle)}</h2>
      {text(c, "text") && <p className="mb-0 mt-3 max-w-[460px] text-[16px] leading-[1.55] opacity-90">{text(c, "text")}</p>}
    </div>
  );
  const button = <SiteButton site={site} c={c} labelKey="buttonLabel" fallbackLabel={fallbackLabel} fallbackHref={href} className="min-h-[54px] rounded-full px-8 text-[16px] font-extrabold" filled={{ background: "var(--an-btnt)", color: "var(--an-btn)" }} outline={{ borderColor: "var(--an-btnt)" }} />;
  return edge ? (
    <div className="an-rv an-bleed" style={accentBg}>
      <div className="mx-auto flex w-full max-w-[1232px] flex-col items-start gap-4 px-3 py-10 md:flex-row md:items-center md:justify-between md:gap-8 md:px-6 md:py-14">{words}{button}</div>
    </div>
  ) : (
    <div className="an-rv flex flex-col items-start gap-4 rounded-[26px] p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:p-12" style={accentBg}>{words}{button}</div>
  );
}

/* ---------------------------- pricing and team ---------------------------- */

export function Pricing({ c, variant, bookHref, card }: { c: Content; variant: string; bookHref: (service?: string) => string; card: string }): ReactNode {
  const rows = items<{ name?: string; text?: string; price?: string }>(c);
  const head = <Heading title={text(c, "title", "What we do")} intro={text(c, "intro")} />;

  if (variant === "cards") {
    return (
      <>
        {head}
        <div className="grid gap-3 md:gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))" }}>
          {rows.map((r, i) => (
            <div key={i} className={cn("an-rv flex flex-col gap-3 rounded-[20px] border p-5 md:p-6", card)} style={cardStyle}>
              <h3 className="an-big m-0 text-[22px] leading-tight">{r.name}</h3>
              {r.price && <strong className="an-big text-[30px] leading-none" style={{ color: "var(--an-act)" }}>{r.price}</strong>}
              {r.text && <p className="m-0 text-[15px] leading-[1.55]" style={muted}>{r.text}</p>}
              <a href={bookHref(r.name)} className="an-btn mt-auto flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-bold no-underline" style={accentBg}>Book</a>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      {head}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map((r, i) => (
          <li key={i} className={cn("an-rv flex flex-col gap-3 rounded-[18px] border p-5 md:flex-row md:items-center md:justify-between md:gap-6 md:p-6", card)} style={cardStyle}>
            <div className="min-w-0 flex-1">
              <h3 className="an-big m-0 text-[22px] leading-tight">{r.name}</h3>
              {r.text && <p className="mb-0 mt-1.5 text-[15px] leading-[1.55]" style={muted}>{r.text}</p>}
            </div>
            <div className="flex items-center justify-between gap-4 md:justify-end">
              {r.price && <strong className="text-[18px]" style={{ color: "var(--an-act)" }}>{r.price}</strong>}
              <a href={bookHref(r.name)} className="an-btn flex min-h-11 items-center rounded-full px-5 text-sm font-bold no-underline" style={accentBg}>Book</a>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Team({ c, variant, card }: { c: Content; variant: string; card: string }) {
  const people = items<{ name?: string; role?: string; text?: string; photo?: string }>(c);
  const head = <Heading title={text(c, "title", "Meet the team")} intro={text(c, "intro")} />;

  if (variant === "list") {
    return (
      <>
        {head}
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2 md:gap-4">
          {people.map((p, i) => (
            <li key={i} className={cn("an-rv flex items-center gap-4 rounded-[18px] border p-4", card)} style={cardStyle}>
              <Photo src={p.photo} label={p.name ?? "team member"} className="size-20 shrink-0 rounded-full" />
              <div className="min-w-0">
                <h3 className="an-big m-0 text-[20px] leading-tight">{p.name}</h3>
                {p.role && <span className="block text-[14px] font-semibold" style={{ color: "var(--an-act)" }}>{p.role}</span>}
                {p.text && <p className="mb-0 mt-1 text-[14px] leading-[1.5]" style={muted}>{p.text}</p>}
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <>
      {head}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
        {people.map((p, i) => (
          <div key={i} className={cn("an-rv overflow-hidden rounded-[20px] border", card)} style={cardStyle}>
            <Photo src={p.photo} label={p.name ?? "team member"} className="aspect-[4/3] w-full" />
            <div className="p-5">
              <h3 className="an-big m-0 text-[22px] leading-tight">{p.name}</h3>
              {p.role && <span className="mt-1 block text-[14px] font-semibold" style={{ color: "var(--an-act)" }}>{p.role}</span>}
              {p.text && <p className="mb-0 mt-2 text-[15px] leading-[1.55]" style={muted}>{p.text}</p>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------------------------- menu ---------------------------------- */

type Dish = { group?: string; name?: string; text?: string; price?: string; photo?: string };

/** Dishes in the order the owner wrote them, gathered under their group headings (Starters, Mains…). */
function grouped(dishes: Dish[]): { group: string; dishes: Dish[] }[] {
  const out: { group: string; dishes: Dish[] }[] = [];
  for (const d of dishes) {
    const group = typeof d.group === "string" ? d.group.trim() : "";
    const last = out[out.length - 1];
    if (last && last.group === group) last.dishes.push(d);
    else out.push({ group, dishes: [d] });
  }
  return out;
}

export function Menu({ c, variant, card, orderHref }: { c: Content; variant: string; card: string; orderHref?: (dish: string) => string }) {
  // The owner can blank the button's words to take it off.
  const orderLabel = orderHref ? text(c, "orderLabel").trim() : "";
  const order = (d: Dish) =>
    orderLabel && orderHref && d.name ? (
      <a href={orderHref(d.name)} className="an-btn mt-3 inline-flex min-h-10 items-center rounded-full px-5 text-[13px] font-bold no-underline" style={accentBg}>{orderLabel}</a>
    ) : null;
  const sets = grouped(items<Dish>(c));
  const head = <Heading title={text(c, "title", "The menu")} intro={text(c, "intro")} />;

  return (
    <>
      {head}
      <div className="flex flex-col gap-10 md:gap-14">
        {sets.map((set, n) => (
          <div key={n} className="an-rv">
            {set.group && <h3 className="an-big mb-4 mt-0 text-[26px] leading-none md:mb-6 md:text-[34px]" style={{ color: "var(--an-act)" }}>{set.group}</h3>}

            {variant === "cards" ? (
              <div className="grid gap-3 md:gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 250px), 1fr))" }}>
                {set.dishes.map((d, i) => (
                  <div key={i} className={cn("overflow-hidden rounded-[20px] border", card)} style={cardStyle}>
                    <Photo src={d.photo} label={d.name ?? "dish"} className="aspect-[4/3] w-full" />
                    <div className="p-4 md:p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="an-big m-0 text-[20px] leading-tight">{d.name}</h4>
                        {d.price && <strong className="shrink-0 text-[16px]" style={{ color: "var(--an-act)" }}>{d.price}</strong>}
                      </div>
                      {d.text && <p className="mb-0 mt-1.5 text-[14px] leading-[1.55]" style={muted}>{d.text}</p>}
                      {order(d)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="m-0 grid list-none gap-x-12 gap-y-5 p-0 md:grid-cols-2">
                {set.dishes.map((d, i) => (
                  <li key={i}>
                    <div className="flex items-baseline gap-3">
                      <h4 className="an-big m-0 text-[19px] leading-tight md:text-[21px]">{d.name}</h4>
                      <span aria-hidden="true" className="min-w-4 flex-1 border-b border-dotted" style={{ borderColor: "var(--an-line)" }} />
                      {d.price && <strong className="shrink-0 text-[17px]" style={{ color: "var(--an-act)" }}>{d.price}</strong>}
                    </div>
                    {d.text && <p className="mb-0 mt-1 text-[14px] leading-[1.55]" style={muted}>{d.text}</p>}
                    {order(d)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
