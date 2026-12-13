"use client";

import { useRef, useState } from "react";
import { safeUrl } from "../anchor/helpers";
import { Words } from "./Words";
import { Icon, isIconKey } from "../shared/icons";
import type { EventRow } from "./EventsLayouts";

const muted = { color: "var(--an-mu)" } as const;
const when = (e: EventRow) => [[e.day, e.month].filter(Boolean).join(" "), e.time].filter(Boolean).join(" · ");
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Cover({ src, label, className }: { src: unknown; label: string; className?: string }) {
  const url = safeUrl(src);
  return (
    <div className={`hr-pic ${className ?? ""}`} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
    </div>
  );
}

/** Events in a row that slides sideways, with round arrows floating over its two edges. With sideways scrolling off, they sit in a grid. */
export function EventsFloat({ events, visit, rail }: { events: EventRow[]; visit: string; rail: boolean }) {
  const el = useRef<HTMLDivElement>(null);

  const go = (dir: number) => {
    const row = el.current;
    const first = row?.children[0] as HTMLElement | undefined;
    if (!row || !first) return;
    row.scrollBy({ left: (first.offsetWidth + 20) * dir, behavior: reduced() ? "auto" : "smooth" });
  };

  const card = (e: EventRow, i: number) => (
    <a key={i} href={visit} className={`lu-event hr-card an-rv overflow-hidden text-inherit no-underline ${rail ? "w-[280px] shrink-0 snap-start md:w-[340px]" : ""}`}>
      <Cover src={e.photo} label={e.name ?? "event"} className="h-[190px] !rounded-none" />
      <div className="px-5 pb-5 pt-4">
        <div className="text-[19px] font-bold leading-[1.25]"><Words c={e} k="name" /></div>
        {e.place && <div className="mt-1 text-[14px] font-semibold" style={{ color: "var(--hr-acc)" }}><Words c={e} k="place" /></div>}
        {when(e) && <div className="mt-1 text-[14px]" style={muted}>{when(e)}</div>}
      </div>
    </a>
  );

  if (!rail) return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map(card)}</div>;

  return (
    <div className="relative">
      <div ref={el} className="lu-rail flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-4 pt-1" tabIndex={0} aria-label="Events">
        {events.map(card)}
      </div>
      {events.length > 1 && (
        <>
          <button type="button" className="lu-arrow lu-arrow-l" aria-label="Previous events" onClick={() => go(-1)}>←</button>
          <button type="button" className="lu-arrow lu-arrow-r" aria-label="More events" onClick={() => go(1)}>→</button>
        </>
      )}
    </div>
  );
}

export type Team = { name?: string; text?: string; photo?: string; icon?: string; linkLabel?: string; link?: string };

const FALLBACK_ICONS = ["users", "smile", "bolt", "gift", "heart", "book"];

/** Get involved as a list of tabs, each with an icon, and one card beside it: title, words, a link and a photo. */
export function InvolvedIcons({ teams, visit }: { teams: Team[]; visit: string }) {
  const [at, setAt] = useState(0);
  const t = teams[Math.min(at, teams.length - 1)];
  if (!t) return null;
  const href = safeUrl(t.link) ?? visit;

  return (
    <div className="an-rv grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2.3fr)] md:gap-6">
      <div role="tablist" aria-label="Ways to get involved" className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-col md:overflow-visible md:px-0 md:pb-0">
        {teams.map((g, i) => {
          const icon = isIconKey(g.icon) ? g.icon : FALLBACK_ICONS[i % FALLBACK_ICONS.length];
          return (
            <button key={i} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)} className="lu-tab" data-on={i === at ? "1" : "0"}>
              <span className="lu-tab-ico"><Icon name={icon} size={20} /></span>
              <span className="text-left"><Words c={g} k="name" /></span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="hr-card p-5 md:p-8">
        <div className="text-[22px] font-bold md:text-[26px]"><Words c={t} k="name" /></div>
        {t.text && <p className="mb-0 mt-2 max-w-[640px] text-base leading-[1.65]" style={muted}><Words c={t} k="text" /></p>}
        <a href={href} className="mt-3 inline-block text-[15px] font-bold no-underline" style={{ color: "var(--hr-acc)" }}>{t.linkLabel?.trim() || "Get involved"} →</a>
        <Cover src={t.photo} label={t.name ?? "team"} className="mt-5 h-[220px] w-full rounded-[20px] md:h-[360px]" />
      </div>
    </div>
  );
}
