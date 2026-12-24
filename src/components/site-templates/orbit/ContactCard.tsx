"use client";

import { useState } from "react";
import { sendEnquiry, StoreError } from "@/lib/site-store";

/** Orbit's message form. The business is emailed and sees it under Enquiries. It only sends from a live website. */
export function ContactCard({ site, enabled, buttonLabel, thanks }: { site: string; enabled: boolean; buttonLabel: string; thanks: string }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", company: "", message: "", trap: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled) return setError("This is a preview. The form works on your live website.");
    if (form.name.trim().length < 2) return setError("Tell us your name.");
    if (!form.phone.trim()) return setError("Give a phone number so we can reply.");
    if (!form.message.trim()) return setError("Write your message.");
    setError("");
    setBusy(true);
    const company = form.company.trim();
    const details = company ? `Company: ${company}\n\n${form.message.trim()}` : form.message.trim();
    try {
      await sendEnquiry(site, { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined, service: "Message from the website", details, website: form.trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof StoreError ? err.message : "We could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="or-form">
        <p className="text-lg font-semibold">{thanks}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="or-form">
      {/* Hidden from people; robots fill it in and are quietly ignored. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={form.trap} onChange={set("trap")} /></label>
      </div>
      <input className="st-input" placeholder="Name" aria-label="Name" autoComplete="name" maxLength={80} value={form.name} onChange={set("name")} />
      <input className="st-input" placeholder="Phone number" aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={form.phone} onChange={set("phone")} />
      <input className="st-input" placeholder="Email (optional)" aria-label="Email" type="email" autoComplete="email" maxLength={160} value={form.email} onChange={set("email")} />
      <input className="st-input" placeholder="Company name (optional)" aria-label="Company name" autoComplete="organization" maxLength={80} value={form.company} onChange={set("company")} />
      <textarea className="st-input" placeholder="Message" aria-label="Message" maxLength={900} value={form.message} onChange={set("message")} />
      {error && <p role="alert" className="text-sm font-semibold" style={{ color: "var(--an-act)" }}>{error}</p>}
      <button type="submit" disabled={busy} className="an-btn or-btn cursor-pointer justify-self-end border-0 disabled:opacity-60" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
        {busy ? "Sending…" : buttonLabel}
      </button>
    </form>
  );
}
