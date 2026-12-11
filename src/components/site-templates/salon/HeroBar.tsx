"use client";

import { useState } from "react";
import { clock } from "./times";

/** The booking bar on the first screen: a service, a day and a time. It sends the visitor to the booking page with those filled in. */
export function HeroBar({ services, times, bookHref }: { services: string[]; times: string[]; bookHref: string }) {
  const [service, setService] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const [base] = bookHref.split("#");
    const params = new URLSearchParams();
    if (service) params.set("service", service);
    if (day) params.set("day", day);
    if (day && time) params.set("time", time);
    const q = params.toString();
    window.location.href = `${base}${q ? `${base.includes("?") ? "&" : "?"}${q}` : ""}#book`;
  }

  const field = "min-h-12 w-full min-w-0 cursor-pointer border-0 bg-transparent px-3 text-[15px] outline-none";
  const cell = "flex min-w-0 flex-1 flex-col justify-center border-b py-1 md:border-b-0 md:border-l md:py-0 md:first:border-l-0";

  return (
    <form onSubmit={go} className="flex w-full max-w-[860px] flex-col gap-1 rounded-[24px] p-2 md:flex-row md:items-stretch md:gap-0 md:rounded-full md:p-1.5" style={{ background: "var(--an-card)", color: "var(--an-tx)", boxShadow: "var(--an-shadow)" }}>
      {services.length > 0 && (
        <label className={cell} style={{ borderColor: "var(--an-line)" }}>
          <span className="px-3 pt-1 text-[11px] font-bold tracking-[.08em]" style={{ color: "var(--an-mu)" }}>SERVICE</span>
          <select className={field} value={service} onChange={(e) => setService(e.target.value)} aria-label="Service">
            <option value="">Any service</option>
            {services.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
      <label className={cell} style={{ borderColor: "var(--an-line)" }}>
        <span className="px-3 pt-1 text-[11px] font-bold tracking-[.08em]" style={{ color: "var(--an-mu)" }}>DAY</span>
        <input className={field} type="date" min={today} value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day" />
      </label>
      <label className={cell} style={{ borderColor: "var(--an-line)" }}>
        <span className="px-3 pt-1 text-[11px] font-bold tracking-[.08em]" style={{ color: "var(--an-mu)" }}>TIME</span>
        <select className={field} value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time">
          <option value="">Any time</option>
          {times.map((t) => <option key={t} value={t}>{clock(t)}</option>)}
        </select>
      </label>
      <button type="submit" className="an-btn min-h-12 shrink-0 cursor-pointer rounded-full border-0 px-8 text-base font-bold" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
        Book
      </button>
    </form>
  );
}
