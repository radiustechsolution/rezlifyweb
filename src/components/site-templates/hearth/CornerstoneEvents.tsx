import { safeUrl } from "../anchor/helpers";
import { Words } from "./Words";
import type { EventRow } from "./EventsLayouts";

const muted = { color: "var(--an-mu)" } as const;
const when = (e: EventRow) => [[e.day, e.month].filter(Boolean).join(" "), e.time].filter(Boolean).join(" · ");

/** One large picture beside a list of events: the picture is the first event's photo, each row opens the visit page. */
export function EventsFeature({ events, visit }: { events: EventRow[]; visit: string }) {
  const photo = safeUrl(events.find((e) => safeUrl(e.photo))?.photo);
  return (
    <div className="grid items-start gap-6 md:grid-cols-[5fr_6fr] md:gap-10">
      <div className="hr-pic an-rv h-[240px] md:h-[420px]" role={photo ? undefined : "img"} aria-label={photo ? undefined : "Photo placeholder: events"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="" loading="lazy" className="hr-img" /> : <span>Photo</span>}
      </div>
      <div className="flex flex-col gap-3">
        {events.map((e, i) => (
          <a key={i} href={visit} className="hr-card hr-lift an-rv flex items-center justify-between gap-4 px-5 py-4 text-inherit no-underline">
            <span>
              <span className="block text-[13px]" style={muted}>{[when(e), e.place].filter(Boolean).join(" · ")}</span>
              <span className="hr-h mt-1 block text-[20px] !leading-[1.2]"><Words c={e} k="name" /></span>
              {e.text && <span className="mt-1 block text-[14px] leading-[1.5]" style={muted}><Words c={e} k="text" /></span>}
            </span>
            <span aria-hidden="true" className="text-2xl" style={muted}>›</span>
          </a>
        ))}
      </div>
    </div>
  );
}
