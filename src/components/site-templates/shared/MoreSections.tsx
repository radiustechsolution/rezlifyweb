import type { PublishedSite } from "@/lib/server/sites";
import { items, pageHref, text } from "../anchor/helpers";
import { Heading, Photo } from "./blocks";
import { BranchMap, type Branch, type Clip, Playlist, Screen } from "./MoreClient";

/** Video, service times and opening hours, and branches. Four looks each, in the design's own colours and lettering. */

type Content = Record<string, unknown>;
export type Hour = { day?: string; time?: string; note?: string };

const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const solid = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const columns = (min: number) => ({ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))` });
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const directions = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

function Live({ note }: { note: string }) {
  if (!note) return null;
  return (
    <p className="anx-card anx-live m-0 mb-4 inline-flex items-center gap-2.5 self-start px-4 py-2.5 text-[14px] font-bold md:mb-6">
      <span aria-hidden="true" className="anx-dot" />
      {note}
    </p>
  );
}

/** A row with nothing filled in yet is left out, so a fresh section never shows an empty box. */
export const clipsOf = (c: Content) => items<Clip>(c).filter((v) => v.videoUrl || v.photo);
export const hoursOf = (c: Content) => items<Hour>(c).filter((r) => r.day || r.time);
export const branchesOf = (c: Content) => items<Branch>(c).filter((r) => r.name || r.address);

export function Videos({ c, variant }: { c: Content; variant: string }) {
  const clips = clipsOf(c);
  const head = (
    <div className="flex flex-col">
      <Heading title={text(c, "title", "Watch")} intro={text(c, "intro")} />
      <Live note={text(c, "liveNote")} />
    </div>
  );

  if (variant === "cards") {
    return (
      <>
        {head}
        <div className="grid gap-4 md:gap-6" style={columns(270)}>
          {clips.map((clip, i) => (
            <article key={i} className="anx-card an-rv flex flex-col gap-3 p-3">
              <Screen clip={clip} className="anx-inside" />
              <div className="flex flex-col gap-1.5 px-2 pb-2">
                <h3 className="an-big m-0 text-[19px] leading-tight">{clip.title}</h3>
                {clip.text && <p className="m-0 text-[14px] leading-[1.6]" style={muted}>{clip.text}</p>}
              </div>
            </article>
          ))}
        </div>
      </>
    );
  }

  if (variant === "playlist") {
    return (
      <>
        {head}
        <Playlist clips={clips} />
      </>
    );
  }

  if (variant === "beside") {
    return (
      <>
        {head}
        <div className="flex flex-col gap-10 md:gap-16">
          {clips.map((clip, i) => (
            <div key={i} className="an-rv grid items-center gap-4 md:grid-cols-2 md:gap-12">
              <Screen clip={clip} className={i % 2 ? "md:order-2" : ""} />
              <div className="flex flex-col gap-3">
                <span className="text-[13px] font-bold tracking-[0.18em]" style={act}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="an-big m-0 text-[clamp(24px,3vw,36px)] leading-[1.1]">{clip.title}</h3>
                {clip.text && <p className="m-0 max-w-[440px] text-[16px] leading-[1.7]" style={muted}>{clip.text}</p>}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  // "feature": one large video.
  const [first, ...more] = clips;
  return (
    <>
      {head}
      <Screen clip={first} />
      <div className="mt-4 flex flex-col gap-2 md:mt-6 md:flex-row md:items-start md:justify-between md:gap-10">
        <h3 className="an-big m-0 text-[clamp(22px,2.6vw,32px)] leading-[1.1]">{first.title}</h3>
        {first.text && <p className="m-0 max-w-[460px] text-[15px] leading-[1.7]" style={muted}>{first.text}</p>}
      </div>
      {more.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 md:gap-4 md:[grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          {more.slice(0, 4).map((clip, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Screen clip={clip} />
              <span className="text-[14px] font-bold">{clip.title}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function Hours({ c, variant, site }: { c: Content; variant: string; site: PublishedSite }) {
  const rows = hoursOf(c);
  const title = text(c, "title", "Opening hours");
  const intro = text(c, "intro");
  const phone = site.contact.phone ?? "";
  const reach = (
    <a href={phone ? telHref(phone) : pageHref(site, "contact", "#contact")} className="anx-btn inline-flex min-h-[50px] items-center justify-center self-start px-6 text-[15px] font-bold no-underline" style={solid}>
      {phone ? "Call us" : "Contact us"}
    </a>
  );
  const lines = (
    <dl className="m-0 flex flex-col">
      {rows.map((r, i) => (
        <div key={i} className="anx-row flex flex-col gap-1 py-4 md:flex-row md:items-baseline md:justify-between md:gap-6">
          <dt className="m-0">
            <span className="an-big block text-[18px] leading-tight md:text-[20px]">{r.day}</span>
            {r.note && <span className="text-[13px]" style={muted}>{r.note}</span>}
          </dt>
          <dd className="m-0 text-[16px] font-bold" style={act}>{r.time}</dd>
        </div>
      ))}
    </dl>
  );

  if (variant === "cards") {
    return (
      <>
        <Heading title={title} intro={intro} />
        <div className="grid gap-3 md:gap-5" style={columns(220)}>
          {rows.map((r, i) => (
            <article key={i} className="anx-card an-rv flex flex-col gap-4 p-6 md:min-h-[180px] md:gap-9">
              <span className="text-[13px] font-bold uppercase tracking-[0.14em]" style={muted}>{r.day}</span>
              <span className="flex flex-col gap-1.5">
                <span className="an-big text-[clamp(24px,2.6vw,32px)] leading-[1.1]" style={act}>{r.time}</span>
                {r.note && <span className="text-[14px]" style={muted}>{r.note}</span>}
              </span>
            </article>
          ))}
        </div>
      </>
    );
  }

  if (variant === "strip") {
    return (
      <div className="anx-card an-rv overflow-hidden">
        <div className="flex flex-col gap-1 px-6 py-5 md:flex-row md:items-baseline md:justify-between md:px-8">
          <h2 className="an-big m-0 text-[24px] leading-tight md:text-[28px]">{title}</h2>
          {intro && <p className="m-0 text-[14px]" style={muted}>{intro}</p>}
        </div>
        <div className="anx-split grid" style={columns(190)}>
          {rows.map((r, i) => (
            <div key={i} className="anx-cell flex flex-col gap-1.5 px-6 py-6 md:px-8">
              <span className="an-big text-[clamp(22px,2.4vw,30px)] leading-none" style={act}>{r.time}</span>
              <span className="text-[15px] font-bold">{r.day}</span>
              {r.note && <span className="text-[13px]" style={muted}>{r.note}</span>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "photo") {
    return (
      <div className="anx-card an-rv grid overflow-hidden md:grid-cols-2">
        <div className="anx-face relative min-h-[220px] md:min-h-[440px]">
          <Photo src={c.photo} label={title} className="absolute inset-0 size-full" />
        </div>
        <div className="flex flex-col gap-3 p-6 md:p-10">
          <h2 className="an-big m-0 text-[clamp(28px,3.6vw,42px)] leading-[1.06]">{title}</h2>
          {intro && <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{intro}</p>}
          {lines}
          {reach}
        </div>
      </div>
    );
  }

  // "list": words on one side, the times on the other.
  return (
    <div className="an-rv grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-14">
      <div className="flex flex-col gap-4">
        <h2 className="an-big m-0 text-[clamp(30px,5vw,52px)] leading-[1.04]">{title}</h2>
        {intro && <p className="m-0 max-w-[380px] text-[16px] leading-[1.65]" style={muted}>{intro}</p>}
        {reach}
      </div>
      <div className="anx-card px-6 py-2 md:px-8">{lines}</div>
    </div>
  );
}

function Reach({ branch, quiet }: { branch: Branch; quiet?: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-2.5">
      {branch.address && (
        <a href={directions(branch.address)} target="_blank" rel="noopener noreferrer" className="anx-btn inline-flex min-h-[44px] items-center px-5 text-[14px] font-bold no-underline" style={solid}>
          Directions
        </a>
      )}
      {branch.phone && (
        <a href={telHref(branch.phone)} className={`anx-btn inline-flex min-h-[44px] items-center px-5 text-[14px] font-bold no-underline ${quiet ? "anx-ghost" : "anx-line"}`} style={{ color: "inherit" }}>
          {branch.phone}
        </a>
      )}
    </span>
  );
}

export function Branches({ c, variant }: { c: Content; variant: string }) {
  const rows = branchesOf(c);
  const head = <Heading title={text(c, "title", "Our branches")} intro={text(c, "intro")} />;

  if (variant === "rows") {
    return (
      <>
        {head}
        <div className="anx-card px-5 md:px-8">
          {rows.map((r, i) => (
            <div key={i} className="anx-row an-rv flex flex-col gap-3 py-6 md:flex-row md:items-center md:gap-8">
              <span className="text-[13px] font-bold tracking-[0.16em] md:w-8 md:flex-none" style={act}>{String(i + 1).padStart(2, "0")}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="an-big text-[22px] leading-tight">{r.name}</span>
                <span className="text-[15px]" style={muted}>{[r.address, r.time].filter(Boolean).join(" · ")}</span>
              </span>
              <Reach branch={r} />
            </div>
          ))}
        </div>
      </>
    );
  }

  if (variant === "map") {
    return (
      <>
        {head}
        <BranchMap rows={rows} />
      </>
    );
  }

  if (variant === "tiles") {
    return (
      <>
        {head}
        <div className="grid gap-3 md:gap-5" style={columns(340)}>
          {rows.map((r, i) => (
            <article key={i} className="anx-round anx-tile an-rv relative flex min-h-[340px] flex-col justify-end overflow-hidden md:min-h-[400px]">
              <Photo src={r.photo} label={r.name ?? "branch"} className="absolute inset-0 size-full" />
              <div className="anx-shade relative flex flex-col gap-2 p-6 pt-20 text-white md:p-7 md:pt-24">
                <h3 className="an-big m-0 text-[clamp(24px,2.8vw,34px)] leading-[1.08]">{r.name}</h3>
                <p className="m-0 mb-2 text-[14px] leading-[1.55] opacity-90">{[r.address, r.time].filter(Boolean).join(" · ")}</p>
                <Reach branch={r} quiet />
              </div>
            </article>
          ))}
        </div>
      </>
    );
  }

  // "cards": a photo card for each branch.
  return (
    <>
      {head}
      <div className="grid gap-3 md:gap-5" style={columns(270)}>
        {rows.map((r, i) => (
          <article key={i} className="anx-card an-rv flex flex-col overflow-hidden">
            {r.photo && <Photo src={r.photo} label={r.name ?? "branch"} className="aspect-[16/10] w-full" />}
            <div className="flex flex-1 flex-col gap-2 p-5 md:p-6">
              <h3 className="an-big m-0 text-[21px] leading-tight">{r.name}</h3>
              <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{r.address}</p>
              {r.time && <p className="m-0 text-[14px] font-bold" style={act}>{r.time}</p>}
              <span className="mt-auto pt-3"><Reach branch={r} /></span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
