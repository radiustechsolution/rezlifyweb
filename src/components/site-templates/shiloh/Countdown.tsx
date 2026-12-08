"use client";

import { useEffect, useState } from "react";

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const WAT = 3600000; // Nigeria is one hour ahead of UTC all year

/** The next time it is this day and hour in Nigeria, as a moment in time; null when the day or time cannot be read. */
export function nextService(day: string, time: string, now = Date.now()): number | null {
  const index = DAYS.indexOf(day.trim().toLowerCase());
  const match = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(time);
  if (index < 0 || !match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();
  if (half === "pm" && hour < 12) hour += 12;
  if (half === "am" && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return null;

  const clock = new Date(now + WAT); // reads as the Nigerian clock when asked in UTC
  const ahead = (index - clock.getUTCDay() + 7) % 7;
  const target = Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth(), clock.getUTCDate() + ahead, hour, minute) - WAT;
  return target > now ? target : target + 7 * 86400000;
}

/** "Next service starts in": a live countdown to the service day and time the owner set. */
export function Countdown({ day, time, remindHref, label, button }: { day: string; time: string; remindHref: string; label: string; button: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = nextService(day, time);
    if (target === null) return;
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [day, time]);

  if (nextService(day, time) === null) return null;

  const total = left === null ? null : Math.floor(left / 1000);
  const parts: [string, string][] = [
    ["DAYS", total === null ? "--" : String(Math.floor(total / 86400)).padStart(2, "0")],
    ["HOURS", total === null ? "--" : String(Math.floor((total % 86400) / 3600)).padStart(2, "0")],
    ["MIN", total === null ? "--" : String(Math.floor((total % 3600) / 60)).padStart(2, "0")],
    ["SEC", total === null ? "--" : String(total % 60).padStart(2, "0")],
  ];

  return (
    <div className="flex flex-col gap-4 rounded-[24px] p-5 md:rounded-[28px] md:p-6" style={{ background: "var(--an-card2)" }}>
      <div className="text-[13px] font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{label}</div>
      <div className="flex gap-2.5" role="timer" aria-label={label}>
        {parts.map(([name, value]) => (
          <div key={name} className="flex-1 rounded-[18px] border py-3.5 text-center md:rounded-[20px] md:py-4" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
            <div className="an-big text-[32px] leading-none md:text-5xl">{value}</div>
            <div className="mt-1 text-xs tracking-[.06em]" style={{ color: "var(--an-mu)" }}>{name}</div>
          </div>
        ))}
      </div>
      <a href={remindHref} className="an-btn flex min-h-[54px] items-center justify-center rounded-[14px] font-bold no-underline" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>{button} ↗</a>
    </div>
  );
}
