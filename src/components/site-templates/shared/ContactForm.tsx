"use client";

import { useState } from "react";
import { sendEnquiry, StoreError } from "@/lib/site-store";

const box = "min-h-12 w-full rounded-[14px] border-[1.5px] bg-transparent px-4 text-base focus:outline-none";
const edge = { borderColor: "var(--an-line)", color: "var(--an-tx)" } as const;

/** A short message form. The business is emailed and sees it under Enquiries. It only sends from a live website. */
export function ContactForm({ site, enabled, note }: { site: string; enabled: boolean; note?: string }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "", trap: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled) return setError("This is a preview. The form works on your live website.");
    if (form.name.trim().length < 2) return setError("Tell us your name.");
    if (!form.phone.trim() && !form.email.trim()) return setError("Give a phone number or an email so we can reply.");
    if (!form.message.trim()) return setError("Write your message.");
    setError("");
    setBusy(true);
    try {
      await sendEnquiry(site, { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined, service: "Message from the website", details: form.message.trim(), website: form.trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof StoreError ? err.message : "We could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-[22px] border p-8 text-center md:rounded-[28px]" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
        <span className="flex size-12 items-center justify-center rounded-full text-2xl" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }} aria-hidden="true">✓</span>
        <p className="m-0 text-lg font-bold">Thank you. We will get back to you soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-[22px] border p-5 md:rounded-[28px] md:p-7" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
      {/* Hidden from people; robots fill it in and are quietly ignored. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={form.trap} onChange={set("trap")} /></label>
      </div>
      <input className={box} style={edge} placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={80} value={form.name} onChange={set("name")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input className={box} style={edge} placeholder="Phone number" aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={form.phone} onChange={set("phone")} />
        <input className={box} style={edge} placeholder="Email (optional)" aria-label="Email" type="email" autoComplete="email" maxLength={160} value={form.email} onChange={set("email")} />
      </div>
      <textarea className={`${box} min-h-32 py-3`} style={edge} placeholder="Your message" aria-label="Your message" maxLength={1000} value={form.message} onChange={set("message")} />
      {error && <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--an-act)" }}>{error}</p>}
      <button type="submit" disabled={busy} className="an-btn flex min-h-14 cursor-pointer items-center justify-center rounded-full border-0 text-base font-bold disabled:opacity-60" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
        {busy ? "Sending…" : "Send message"}
      </button>
      {note && <span className="text-[13px]" style={{ color: "var(--an-mu)" }}>{note}</span>}
    </form>
  );
}
