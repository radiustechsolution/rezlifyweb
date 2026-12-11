"use client";

import { useEffect, useState } from "react";
import { sendEnquiry, StoreError } from "@/lib/site-store";
import { clock } from "./times";

/** The form a visitor fills in to book or ask a question. The business gets it by email. */
export function BookingForm({
  times = [],
  site,
  enabled,
  services,
  buttonLabel,
  thanks,
  serviceLabel = "What do you need?",
  placeholder = "Choose a service",
  detailsLabel = "Anything we should know?",
}: {
  site: string;
  enabled: boolean;
  services: string[];
  buttonLabel: string;
  thanks: string;
  serviceLabel?: string;
  placeholder?: string;
  detailsLabel?: string;
  /** The times of day a client can pick, like "11:00". */
  times?: string[];
}) {
  const [service, setService] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [details, setDetails] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  // A "Book" button on the price list sends the service in the address.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      const wanted = q.get("service");
      if (wanted) setService(wanted.slice(0, 80));
      const d = q.get("day");
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) setDay(d);
      const t = q.get("time");
      if (t && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) setTime(t);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled) return setError("This is a preview. The form works on your live website.");
    if (name.trim().length < 2) return setError("Tell us your name.");
    if (!phone.trim()) return setError("Enter your phone number so we can call you.");
    if (time && !day) return setError("Pick a day for that time.");
    setError("");
    setBusy(true);
    try {
      await sendEnquiry(site, { name, phone, email: email || undefined, service: service || undefined, wanted_on: day || undefined, wanted_time: day && time ? time : undefined, details: details || undefined, website: trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof StoreError ? err.message : "We could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="rounded-[20px] border p-6 text-center" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
        <span className="mx-auto flex size-12 items-center justify-center rounded-full text-2xl" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} aria-hidden="true">✓</span>
        <p className="mb-0 mt-4 text-lg font-bold">{thanks}</p>
      </div>
    );
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      {/* Hidden from people; bots fill it in. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
      </div>

      {services.length > 0 && (
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">{serviceLabel}</span>
          <select className="sl-input" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">{placeholder}</option>
            {services.map((s) => <option key={s} value={s}>{s}</option>)}
            {service && !services.includes(service) && <option value={service}>{service}</option>}
          </select>
        </label>
      )}

      <div className="grid gap-3.5 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Your name</span>
          <input className="sl-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Phone number</span>
          <input className="sl-input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" maxLength={30} />
        </label>
      </div>

      <div className="grid gap-3.5 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Day <span className="font-normal opacity-70">(optional)</span></span>
          <input className="sl-input" type="date" min={today} value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Email <span className="font-normal opacity-70">(optional)</span></span>
          <input className="sl-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={160} />
        </label>
      </div>

      {times.length > 0 && (
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1.5 text-[14px] font-semibold">Time <span className="font-normal opacity-70">(optional)</span></legend>
          <div className="flex flex-wrap gap-2">
            {times.map((t) => (
              <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(time === t ? "" : t)} className="min-h-11 cursor-pointer rounded-[12px] border-[1.5px] px-3.5 text-[14px] font-semibold" style={time === t ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : { background: "transparent", color: "inherit", borderColor: "var(--an-line)" }}>
                {clock(t)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold">{detailsLabel} <span className="font-normal opacity-70">(optional)</span></span>
        <textarea className="sl-input" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} />
      </label>

      {error && <p role="alert" className="m-0 text-[14px] font-semibold" style={{ color: "#C2410C" }}>{error}</p>}

      <button type="submit" disabled={busy} className="an-btn flex min-h-14 items-center justify-center rounded-full px-8 text-base font-extrabold disabled:opacity-60" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
        {busy ? "Sending…" : buttonLabel}
      </button>
    </form>
  );
}
