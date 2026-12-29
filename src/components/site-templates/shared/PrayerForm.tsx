"use client";

import { useEffect, useState } from "react";
import { sendEnquiry, StoreError } from "@/lib/site-store";

/** "How can we pray for you?" The church is emailed the request and sees it under Enquiries. */
export function PrayerForm({
  site,
  enabled,
  buttonLabel,
  thanks,
  note,
  service = "Prayer request",
  messagePlaceholder = "Your prayer request",
  messageRequired = true,
  prefillParam,
  lead,
}: {
  site: string;
  enabled: boolean;
  buttonLabel: string;
  thanks: string;
  note: string;
  service?: string;
  messagePlaceholder?: string;
  messageRequired?: boolean;
  /** A web address ending in ?name=something fills the message with it (for example the problem picked on the home page). */
  prefillParam?: string;
  /** A first line added to what is sent, for example the date picked on a calendar. It stands in for a message. */
  lead?: string;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [request, setRequest] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!prefillParam) return;
    try {
      const value = new URLSearchParams(window.location.search).get(prefillParam);
      if (value) setRequest(value.slice(0, 200));
    } catch {
      /* no address to read: leave the message empty */
    }
  }, [prefillParam]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled) return setError("This is a preview. The form works on your live website.");
    if (name.trim().length < 2) return setError("Tell us your name.");
    if (!phone.trim()) return setError(service === "Prayer request" ? "Enter a phone or WhatsApp number so we can pray with you." : "Enter a phone or WhatsApp number so we can reply.");
    if (messageRequired && !lead && !request.trim()) return setError("Write your message.");
    setError("");
    setBusy(true);
    try {
      await sendEnquiry(site, { name, phone, service, details: [lead, request.trim()].filter(Boolean).join("\n") || undefined, website: trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof StoreError ? err.message : "We could not send your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="rounded-[24px] border p-8 text-center md:rounded-[32px]" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
        <span className="mx-auto flex size-12 items-center justify-center rounded-full text-2xl" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} aria-hidden="true">✓</span>
        <p className="mb-0 mt-4 text-lg font-bold">{thanks}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-[24px] border p-5 md:rounded-[32px] md:p-8" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      </div>
      <input className="gr-input" placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
      <input className="gr-input" placeholder="Phone or WhatsApp number" aria-label="Phone or WhatsApp number" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" maxLength={30} />
      <textarea className="gr-input" placeholder={messagePlaceholder} aria-label={messagePlaceholder} value={request} onChange={(e) => setRequest(e.target.value)} maxLength={1000} />
      {error && <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "#C2410C" }}>{error}</p>}
      <button type="submit" disabled={busy} className="an-btn min-h-14 cursor-pointer rounded-[14px] border-0 text-base font-bold disabled:opacity-60" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
        {busy ? "Sending…" : `${buttonLabel} ↗`}
      </button>
      {note && <span className="text-[13px]" style={{ color: "var(--an-mu)" }}>{note}</span>}
    </form>
  );
}
