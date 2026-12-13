import { safeUrl } from "../anchor/helpers";
import { Words } from "./Words";

export type EventRow = { day?: string; month?: string; name?: string; time?: string; place?: string; text?: string; photo?: string; photosUrl?: string };

const muted = { color: "var(--an-mu)" } as const;
const tone = (i: number) => (i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)");
const when = (e: EventRow) => [[e.day, e.month].filter(Boolean).join(" "), e.time].filter(Boolean).join(" · ");

function Cover({ src, label, className }: { src: unknown; label: string; className?: string }) {
  const url = safeUrl(src);
  return (
    <div className={`hr-pic ${className ?? ""}`} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
    </div>
  );
}

function Photos({ e }: { e: EventRow }) {
  const href = safeUrl(e.photosUrl);
  return href ? <a href={href} className="hr-btn mt-4 !min-h-[40px] !px-4 !text-[14px]">See photos</a> : null;
}

function Card({ e, i, visit, className }: { e: EventRow; i: number; visit: string; className?: string }) {
  return (
    <div className={`hr-card an-rv flex flex-col overflow-hidden ${className ?? ""}`}>
      <Cover src={e.photo} label={e.name ?? "event"} className="h-[170px] shrink-0" />
      <div className="flex flex-1 flex-col p-5">
        <a href={visit} className="text-inherit no-underline">
          {when(e) && <div className="text-[13px] font-extrabold uppercase tracking-[.06em]" style={{ color: tone(i) }}>{when(e)}</div>}
          <div className="hr-h mt-1.5 text-xl"><Words c={e} k="name" /></div>
          {e.place && <div className="mt-1 text-sm" style={muted}><Words c={e} k="place" /></div>}
          {e.text && <p className="mb-0 mt-3 text-[15px] leading-[1.55]" style={muted}><Words c={e} k="text" /></p>}
        </a>
        <div className="mt-auto"><Photos e={e} /></div>
      </div>
    </div>
  );
}

/** The other looks of Events: three across, date rows, and a row that slides sideways. */
export function EventsLayout({ events, layout, visit, rail }: { events: EventRow[]; layout: string; visit: string; rail: boolean }) {
  if (layout === "three") {
    return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((e, i) => <Card key={i} e={e} i={i} visit={visit} />)}</div>;
  }

  if (layout === "slide") {
    return (
      <div className={rail ? "-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-3 md:-mx-8 md:px-8" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"} style={rail ? { scrollbarWidth: "thin" } : undefined}>
        {events.map((e, i) => <Card key={i} e={e} i={i} visit={visit} className={rail ? "w-[280px] shrink-0 snap-start md:w-[330px]" : ""} />)}
      </div>
    );
  }

  return (
    <div>
      {events.map((e, i) => (
        <div key={i} className="an-rv flex items-center gap-4 border-t py-5 md:gap-6 md:py-6" style={{ borderColor: "var(--an-line)", ...(i === events.length - 1 ? { borderBottom: "1px solid var(--an-line)" } : null) }}>
          <div className="w-[64px] shrink-0 rounded-[14px] py-2.5 text-center leading-none md:w-[76px]" style={{ background: "var(--an-card2)", color: tone(i) }}>
            <div className="hr-h text-[26px] md:text-[30px]">{e.day || "·"}</div>
            {e.month && <div className="mt-1 text-[12px] font-extrabold uppercase tracking-[.08em]"><Words c={e} k="month" /></div>}
          </div>
          <a href={visit} className="min-w-0 flex-1 text-inherit no-underline">
            <div className="text-lg font-bold leading-[1.25] md:text-xl"><Words c={e} k="name" /></div>
            <div className="mt-1 text-[15px]" style={muted}>{[e.time, e.place].filter(Boolean).join(" · ")}</div>
            {e.text && <p className="mb-0 mt-2 hidden text-[15px] leading-[1.55] md:block" style={muted}><Words c={e} k="text" /></p>}
          </a>
          <div className="shrink-0"><Photos e={e} /></div>
        </div>
      ))}
    </div>
  );
}
