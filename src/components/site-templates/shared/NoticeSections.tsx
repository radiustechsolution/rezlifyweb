import { items, linkFor, text } from "../anchor/helpers";
import type { PublishedSite } from "@/lib/server/sites";
import { Heading, Photo } from "./blocks";
import { Floating } from "./NoticeClient";

/** The announcement bar and careers. Four looks each, in the design's own colours and lettering. */

type Content = Record<string, unknown>;
type Notice = { text?: string; linkWords?: string; link?: string };
export type Job = { title?: string; type?: string; place?: string; pay?: string; closes?: string; summary?: string; body?: string; link?: string };

const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const primary = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

export const noticesOf = (c: Content) => items<Notice>(c).filter((n) => n.text);
export const jobsOf = (c: Content) => items<Job>(c).filter((j) => j.title);

/** A notice with a date to come down stops showing after it (Lagos time). */
export const noticeOver = (c: Content) => {
  const at = text(c, "hideAt");
  const when = at ? Date.parse(`${at}:00+01:00`) : NaN;
  return !Number.isNaN(when) && when < Date.now();
};

const Horn = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 10v4a1 1 0 001 1h3l8 4V5l-8 4H4a1 1 0 00-1 1zM18 9a4 4 0 010 6M7 15l1.5 5h2.5l-1-4" />
  </svg>
);

export function Announcement({ c, variant, site, preview }: { c: Content; variant: string; site: PublishedSite; preview: boolean }) {
  const notices = noticesOf(c);
  const title = text(c, "title");
  const go = (n: Notice, className: string, style?: React.CSSProperties) => {
    if (!n.linkWords || !n.link) return null;
    const href = linkFor(site, n.link);
    return (
      <a href={href} {...(/^https?:/i.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={className} style={style}>
        {n.linkWords} →
      </a>
    );
  };

  if (variant === "moving") {
    const run = (copy: boolean) => (
      <div className="anx-run" aria-hidden={copy || undefined}>
        {notices.map((n, i) => (
          <span key={i} className="anx-run-item">
            <span>{n.text}</span>
            {!copy && go(n, "font-bold underline underline-offset-4", { color: "inherit" })}
            <span aria-hidden="true" className="opacity-50">✦</span>
          </span>
        ))}
      </div>
    );
    return (
      <div className="anx-slim anx-ticker anx-round text-[15px] font-semibold md:text-[17px]" style={primary}>
        <div className="anx-track">
          {run(false)}
          {run(true)}
        </div>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div className="anx-slim anx-card flex flex-col gap-5 p-5 md:flex-row md:gap-7 md:p-8">
        <span className="anx-file flex size-14 flex-none items-center justify-center" style={act}>
          <Horn size={26} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {title && <p className="an-big m-0 text-[22px] leading-tight md:text-[26px]">{title}</p>}
          {notices.map((n, i) => (
            <div key={i} className="anx-row flex flex-col gap-3 pt-0 md:flex-row md:items-center md:justify-between md:gap-6 [&+&]:pt-4">
              <p className="m-0 text-[16px] leading-[1.6]" style={muted}>{n.text}</p>
              {go(n, "anx-btn inline-flex min-h-11 flex-none items-center self-start px-5 text-[14px] font-bold no-underline", primary)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "float") {
    return (
      <div className="anx-floats">
      <Floating remember={!preview} id={`rz-notice-${notices.map((n) => n.text).join("|").slice(0, 80)}`}>
        <div className="flex flex-col gap-3 p-5">
          <span className="flex items-center gap-2 pr-9 text-[13px] font-bold uppercase tracking-[0.08em]" style={act}>
            <Horn size={18} />
            {title || "Notice"}
          </span>
          {notices.map((n, i) => (
            <div key={i} className="flex flex-col gap-2">
              <p className="m-0 text-[15px] leading-[1.55]">{n.text}</p>
              {go(n, "self-start text-[14px] font-bold no-underline", act)}
            </div>
          ))}
        </div>
      </Floating>
      </div>
    );
  }

  // "bar"
  return (
    <div className="anx-slim anx-round overflow-hidden" style={primary}>
      {notices.map((n, i) => (
        <div key={i} className="anx-line flex flex-col items-center gap-2 px-5 py-3.5 text-center md:flex-row md:justify-center md:gap-5">
          <p className="m-0 flex items-center gap-2.5 text-[15px] font-semibold leading-snug">
            <span className="hidden md:inline-flex"><Horn size={19} /></span>
            {n.text}
          </p>
          {go(n, "text-[14px] font-bold underline underline-offset-4", { color: "inherit" })}
        </div>
      ))}
    </div>
  );
}

/** Whether the closing date the owner wrote has passed. Words we cannot read as a date never close a job. */
const closed = (j: Job) => {
  const when = j.closes ? Date.parse(`${j.closes} 23:59 GMT+0100`) : NaN;
  return !Number.isNaN(when) && when < Date.now();
};

const Tags = ({ j }: { j: Job }) => (
  <span className="flex flex-wrap gap-1.5">
    {[j.type, j.place, j.pay].filter(Boolean).map((t, i) => (
      <span key={i} className="anx-tag px-2.5 py-1 text-[12px] font-semibold">{t}</span>
    ))}
  </span>
);
const closing = (j: Job) => (closed(j) ? "Closed" : j.closes ? `Apply by ${j.closes}` : "");

/** The lines of a description: ones that start with a dash become a list. */
const Words = ({ body }: { body: string }) => {
  const blocks = body.split(/\n\s*\n/).map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);
  return (
    <div className="flex flex-col gap-3 text-[15px] leading-[1.7]" style={muted}>
      {blocks.map((lines, i) => (
        <div key={i} className="flex flex-col gap-1">
          {lines.map((l, n) =>
            /^[-•]\s*/.test(l) ? (
              <p key={n} className="m-0 flex gap-2.5"><span aria-hidden="true" style={act}>•</span>{l.replace(/^[-•]\s*/, "")}</p>
            ) : (
              <p key={n} className="m-0 font-bold" style={{ color: "var(--an-tx)" }}>{l}</p>
            ),
          )}
        </div>
      ))}
    </div>
  );
};

export function Careers({ c, variant, site, apply, contact }: { c: Content; variant: string; site: PublishedSite; /** Where applying goes when the owner gave no link. */ apply: (title: string) => string; contact: string }) {
  const jobs = jobsOf(c);
  const title = text(c, "title", "Work with us");
  const head = <Heading title={title} intro={text(c, "intro")} />;
  const button = (j: Job, className = "") => {
    if (closed(j)) return <span className="anx-tag self-start px-3 py-2 text-[13px] font-bold md:self-center" style={muted}>Closed</span>;
    const link = (j.link ?? "").trim();
    const href = link ? linkFor(site, link) : apply(j.title ?? "");
    return (
      <a href={href} {...(/^https?:/i.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`anx-btn inline-flex min-h-11 flex-none items-center px-6 text-[14px] font-bold no-underline ${className}`} style={primary}>
        Apply
      </a>
    );
  };

  if (jobs.length === 0) {
    return (
      <>
        {head}
        <div className="anx-card flex flex-col items-center gap-4 px-6 py-12 text-center">
          <p className="an-big m-0 text-[22px]">No openings right now</p>
          <p className="m-0 max-w-[440px] text-[15px] leading-[1.6]" style={muted}>{text(c, "noneWords").trim() || "You can still tell us about yourself. We keep good people in mind."}</p>
          <a href={contact} className="anx-btn inline-flex min-h-12 items-center px-6 text-[14px] font-bold no-underline" style={primary}>Get in touch</a>
        </div>
      </>
    );
  }

  if (variant === "cards") {
    return (
      <>
        {head}
        <div className="grid gap-3 md:gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))" }}>
          {jobs.map((j, i) => (
            <div key={i} className="anx-card an-rv flex flex-col gap-4 p-6">
              <span className="an-big text-[22px] leading-snug">{j.title}</span>
              <Tags j={j} />
              {j.summary && <p className="m-0 text-[15px] leading-[1.6]" style={muted}>{j.summary}</p>}
              <span className="mt-auto flex items-center justify-between gap-3 pt-2">
                {button(j)}
                {!closed(j) && <span className="text-[13px]" style={muted}>{closing(j)}</span>}
              </span>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (variant === "open") {
    return (
      <>
        {head}
        <div className="flex flex-col gap-3">
          {jobs.map((j, i) => (
            <details key={i} className="anx-card anx-job" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center gap-4 p-5 md:px-7">
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="an-big text-[19px] leading-snug md:text-[22px]">{j.title}</span>
                  <Tags j={j} />
                </span>
                <svg className="anx-plus flex-none" style={act} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M10 3v14M3 10h14" />
                </svg>
              </summary>
              <div className="anx-row-top flex flex-col gap-5 p-5 md:px-7">
                {j.summary && <p className="m-0 max-w-[720px] text-[15px] leading-[1.7]">{j.summary}</p>}
                {j.body && <Words body={j.body} />}
                <span className="flex flex-wrap items-center gap-4">
                  {button(j)}
                  {!closed(j) && <span className="text-[13px]" style={muted}>{closing(j)}</span>}
                </span>
              </div>
            </details>
          ))}
        </div>
      </>
    );
  }

  const rows = (
    <div className="anx-card px-5 md:px-7">
      {jobs.map((j, i) => (
        <div key={i} className="anx-row flex flex-col gap-3 py-5 md:flex-row md:items-center md:gap-6">
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="an-big text-[19px] leading-snug">{j.title}</span>
            <Tags j={j} />
          </span>
          {!closed(j) && <span className="text-[13px]" style={muted}>{closing(j)}</span>}
          {button(j, "self-start md:self-center")}
        </div>
      ))}
    </div>
  );

  // Without a photo this reads as the plain list.
  if (variant === "photo" && text(c, "photo").trim()) {
    return (
      <div className="grid gap-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
        <div className="flex flex-col gap-5">
          <h2 className="an-big m-0 text-[clamp(30px,4.2vw,48px)] leading-[1.08]">{title}</h2>
          {text(c, "intro") && <p className="m-0 text-[16px] leading-[1.7]" style={muted}>{text(c, "intro")}</p>}
          <Photo src={c.photo} label="team at work" className="anx-round aspect-[4/3] w-full" />
        </div>
        <div className="self-center">{rows}</div>
      </div>
    );
  }

  return (
    <>
      {head}
      {rows}
    </>
  );
}
