import type { CSSProperties, ReactNode } from "react";
import { dayNumber, inkOn, longDate, monthShort, timeOf, yearOf, type EventView } from "@/lib/events";
import { RichText } from "./RichText";
import { ContactOrganiser } from "./ContactOrganiser";

/** The colours a page uses, worked out from the organiser's choices. */
export function paint(event: Pick<EventView, "design" | "theme">) {
  const accent = /^#[0-9a-fA-F]{6}$/.test(event.theme?.accent ?? "") ? event.theme!.accent! : "#0a7a55";
  const dark = event.design === "night" || Boolean(event.theme?.dark);
  return {
    accent,
    onAccent: inkOn(accent),
    dark,
    page: dark ? "#0b0f0e" : event.design === "poster" || event.design === "ticket" ? "#f4f4f5" : "#ffffff",
    card: dark ? "#171c1a" : "#ffffff",
    ink: dark ? "#ffffff" : "#0b0f0e",
    soft: dark ? "#b7bfbc" : "#5c6360",
    line: dark ? "#333a37" : "#e4e4e7",
    radius: event.theme?.rounded === false ? 6 : 24,
    header: event.theme?.header !== false,
  };
}
export type Paint = ReturnType<typeof paint>;

/** The top of the page in the chosen design: everything above the registration form. */
export function EventHero({ event, action, noLogo }: { event: EventView; action?: ReactNode; noLogo?: boolean }) {
  const p = paint(event);
  const where = [event.venue, event.city].filter(Boolean).join(", ");
  const when = event.startsAt ? `${longDate(event.startsAt)} · ${timeOf(event.startsAt)}` : "";
  const head: CSSProperties = p.header ? { background: p.accent, color: p.onAccent } : { background: p.card, color: p.ink };
  const logo = event.logoUrl && !noLogo ? <img src={event.logoUrl} alt="" className="h-11 w-auto max-w-40 self-start object-contain" /> : null;
  // Every design opens the same way: the picture, shown in its own shape up to a sensible height.
  const header = event.bannerUrl ? (
    <img src={event.bannerUrl} alt="" className={`block h-auto w-full object-cover ${event.kind === "form" ? "max-h-56" : "max-h-[560px]"}`} style={{ borderRadius: p.radius }} />
  ) : (
    <div className={`w-full ${event.kind === "form" ? "aspect-[4/1]" : "aspect-[4/3]"}`} style={{ background: p.header ? p.accent : p.line, borderRadius: p.radius }} />
  );
  const contact = <ContactOrganiser phone={event.contactPhone} title={event.title} line={p.line} />;
  const about = event.description ? <RichText text={event.description} className="text-[15px] leading-relaxed" /> : null;
  const facts = [
    when && ["When", when],
    where && ["Where", where],
    event.seatsLeft !== null && ["Places left", String(event.seatsLeft)],
  ].filter(Boolean) as [string, string][];
  const map = where && !event.isOnline ? (
    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`} target="_blank" rel="noopener" className="text-[13px] font-bold underline">Directions</a>
  ) : null;
  const rows = (
    <dl className="m-0">
      {facts.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-t py-3.5 text-[15px]" style={{ borderColor: p.line }}>
          <dt style={{ color: p.soft }}>{k}</dt>
          <dd className="m-0 text-right font-bold">{v}</dd>
        </div>
      ))}
    </dl>
  );

  if (event.design === "editorial") {
    return (
      <div className="grid gap-5">
        {header}
        {logo}
        <div className="flex justify-between border-b-[3px] pb-3 text-[13px] font-bold" style={{ borderColor: p.ink }}>
          <span>{event.city}</span>
          <span>{event.startsAt ? `${longDate(event.startsAt)} ${yearOf(event.startsAt)}` : ""}</span>
        </div>
        <h1 className="m-0 break-words font-serif text-[52px] font-semibold leading-none tracking-tight">{event.title}</h1>
        <Subtitle text={event.subtitle} />
        {about}
        {rows}
        {map}
        {contact}
        {action}
      </div>
    );
  }

  if (event.design === "photo") {
    return (
      <div className="grid gap-4">
        {header}
        {logo}
        {event.startsAt && <p className="m-0 text-sm font-extrabold">{when}</p>}
        <h1 className="m-0 break-words text-[36px] font-extrabold leading-[1.05] tracking-tight">{event.title}</h1>
        <Subtitle text={event.subtitle} />
        {where && <p className="m-0 text-[15px]" style={{ color: p.soft }}>{where}</p>}
        {map}
        {about}
        {contact}
        {action}
      </div>
    );
  }

  if (event.design === "night") {
    return (
      <div className="grid gap-5">
        {header}
        {logo}
        {event.startsAt && <p className="m-0 text-[13px] font-extrabold uppercase" style={{ color: p.soft }}>{when}</p>}
        <h1 className="m-0 break-words text-[64px] font-extrabold uppercase leading-[0.9] tracking-[-0.04em]">{event.title}</h1>
        <Subtitle text={event.subtitle} />
        <div className="h-2 w-24" style={{ background: p.accent === "#0b0f0e" ? "#ffffff" : p.accent }} />
        {about}
        {rows}
        {map}
        {contact}
        {action}
      </div>
    );
  }

  if (event.design === "ticket") {
    return (
      <div className="grid gap-3">
      {header}
      <div className="overflow-hidden" style={{ background: p.card, borderRadius: p.radius }}>
        <div className="flex min-h-56 flex-col justify-between gap-8 p-6" style={head}>
          {logo ?? <span className="text-[13px] font-extrabold uppercase">Admit one</span>}
          <h1 className="m-0 break-words text-[42px] font-extrabold leading-none tracking-tight">{event.title}</h1>
          <Subtitle text={event.subtitle} />
        </div>
        <dl className="m-0 grid grid-cols-2 gap-5 p-6">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px]" style={{ color: p.soft }}>{k}</dt>
              <dd className="m-0 text-[17px] font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-4 border-t-[3px] border-dashed p-6" style={{ borderColor: p.line }}>
          {about}
          {map}
          {contact}
          {action}
        </div>
      </div>
      </div>
    );
  }

  // Poster: a giant date and tiles.
  const tile: CSSProperties = { background: p.card, borderRadius: p.radius };
  return (
    <div className="grid gap-2.5">
      {header}
      <div className="flex flex-col justify-between gap-6 p-6" style={{ ...head, borderRadius: p.radius }}>
        <div className="flex items-start justify-between gap-3">{logo ?? <span />}</div>
        {event.startsAt && (
          <div className="flex items-end gap-3">
            <span className="text-[120px] font-extrabold leading-[0.78] tracking-[-0.05em]">{dayNumber(event.startsAt)}</span>
            <span className="text-[22px] font-extrabold leading-tight">{monthShort(event.startsAt)}<br />{yearOf(event.startsAt)}</span>
          </div>
        )}
        <h1 className="m-0 break-words text-[40px] font-extrabold leading-none tracking-tight">{event.title}</h1>
        <Subtitle text={event.subtitle} />
      </div>
      {(where || event.startsAt) && (
        <div className="grid grid-cols-2 gap-2.5">
          {where && <div className="grid gap-1 p-4" style={tile}><span className="text-[12px]" style={{ color: p.soft }}>Where</span><strong className="text-[16px]">{where}</strong>{map}</div>}
          {event.startsAt && <div className="grid content-start gap-1 p-4" style={tile}><span className="text-[12px]" style={{ color: p.soft }}>Time</span><strong className="text-[16px]">{timeOf(event.startsAt)}</strong></div>}
        </div>
      )}
      {(event.registered > 0 || event.seatsLeft !== null) && (
        <div className="flex justify-between p-4" style={tile}>
          <strong>{event.registered} going</strong>
          {event.seatsLeft !== null && <span style={{ color: p.soft }}>{event.seatsLeft} places left</span>}
        </div>
      )}
      {about && <div className="p-4" style={tile}>{about}</div>}
      {contact}
      {action}
    </div>
  );
}

function Subtitle({ text }: { text?: string | null }) {
  return text ? <p className="m-0 break-words text-[17px] font-semibold leading-snug opacity-75">{text}</p> : null;
}
