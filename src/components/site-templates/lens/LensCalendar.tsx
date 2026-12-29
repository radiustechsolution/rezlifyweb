"use client";

import { useEffect, useState } from "react";
import { PrayerForm } from "../shared/PrayerForm";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const keyOf = (y: number, m: number, d: number) => `${y}-${m}-${d}`;

/** The day an owner wrote: "16 Jan 2027", "Sat 16 January" (the next one) or "2027-01-16". */
function dayOf(written: string, today: Date): string | null {
  const iso = written.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return keyOf(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const m = written.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,})\.?,?\s*(\d{4})?/);
  if (!m) return null;
  const month = MONTHS.findIndex((n) => n.toLowerCase().startsWith(m[2].slice(0, 3).toLowerCase()));
  if (month < 0) return null;
  const day = Number(m[1]);
  let year = m[3] ? Number(m[3]) : today.getFullYear();
  if (!m[3] && new Date(year, month, day) < today) year += 1;
  return keyOf(year, month, day);
}

/** Pick a date on a calendar, with the taken days crossed out, then send the request. */
export function LensCalendar({ taken, site, enabled, buttonLabel, thanks, note }: { taken: string[]; site: string; enabled: boolean; buttonLabel: string; thanks: string; note: string }) {
  // Today is read on the visitor's own device, after the page arrives.
  const [today, setToday] = useState<Date | null>(null);
  const [ahead, setAhead] = useState(0);
  const [chosen, setChosen] = useState<Date | null>(null);
  useEffect(() => {
    const now = new Date();
    setToday(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  }, []);

  const busy = new Set(today ? taken.map((t) => dayOf(t, today)).filter(Boolean) : []);
  const month = today ? new Date(today.getFullYear(), today.getMonth() + ahead, 1) : null;
  const lead = month ? (month.getDay() + 6) % 7 : 0;
  const length = month ? new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() : 0;
  const words = chosen ? `${DAYS[chosen.getDay()]} ${chosen.getDate()} ${MONTHS[chosen.getMonth()]} ${chosen.getFullYear()}` : "";
  const arrow = "flex size-11 cursor-pointer items-center justify-center rounded-full border bg-transparent text-lg disabled:cursor-default disabled:opacity-30";

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <strong aria-live="polite">{month ? `${MONTHS[month.getMonth()]} ${month.getFullYear()}` : " "}</strong>
          <span className="flex gap-2">
            <button type="button" className={arrow} style={{ borderColor: "var(--an-line)", color: "inherit" }} disabled={ahead === 0} onClick={() => setAhead((a) => a - 1)} aria-label="Month before">←</button>
            <button type="button" className={arrow} style={{ borderColor: "var(--an-line)", color: "inherit" }} disabled={ahead >= 17} onClick={() => setAhead((a) => a + 1)} aria-label="Next month">→</button>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[12px]" style={{ color: "var(--an-mu)" }} aria-hidden="true">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-2 grid min-h-[268px] grid-cols-7 content-start gap-1">
          {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
          {month && today && Array.from({ length }, (_, i) => {
            const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
            const full = busy.has(keyOf(date.getFullYear(), date.getMonth(), date.getDate()));
            const off = full || date < today;
            const on = chosen?.getTime() === date.getTime();
            return (
              <button
                key={i}
                type="button"
                disabled={off}
                aria-pressed={on}
                aria-label={`${i + 1} ${MONTHS[month.getMonth()]}${full ? ", taken" : ""}`}
                onClick={() => setChosen(date)}
                className={`min-h-11 cursor-pointer rounded-[6px] border p-0 text-sm disabled:cursor-default ${full ? "line-through" : ""}`}
                style={{ borderColor: off ? "transparent" : on ? "var(--an-btn)" : "var(--an-line)", background: on ? "var(--an-btn)" : "transparent", color: on ? "var(--an-btnt)" : off ? "var(--an-mu)" : "inherit", opacity: date < today ? 0.35 : 1 }}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="mb-0 mt-3 text-[15px]" style={{ color: "var(--an-mu)" }} aria-live="polite">{words ? `You chose ${words}.` : "No date chosen yet. Crossed-out days are taken."}</p>
      </div>
      <PrayerForm site={site} enabled={enabled} buttonLabel={buttonLabel} thanks={thanks} note={note} service="Booking enquiry" lead={words ? `Date wanted: ${words}` : undefined} messagePlaceholder="The place and what you have in mind" prefillParam="package" />
    </div>
  );
}
