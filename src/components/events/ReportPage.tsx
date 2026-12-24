"use client";

import { useState, type FormEvent } from "react";
import type { Paint } from "./EventDesigns";

const REASONS = [
  { id: "scam", label: "It looks like a scam" },
  { id: "fake_item", label: "It is not real, or pretends to be someone else" },
  { id: "offensive", label: "It is offensive or harmful" },
  { id: "other", label: "Something else" },
];

/** A quiet link under an event or form, for anyone who thinks something is wrong with it. */
export function ReportPage({ slug, kind, p }: { slug: string; kind: string; p: Paint }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [thanks, setThanks] = useState("");

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!reason) return setError("Choose what is wrong.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/events/${slug}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details: details.trim() || null, email: email.trim() || null, website }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message ?? "Something went wrong. Please try again.");
      setThanks(body?.message ?? "Thank you.");
    } catch (err) {
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-[10px] border bg-transparent px-3 text-[15px]";

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mx-auto min-h-10 px-3 text-[12px] underline" style={{ color: p.soft }}>
        Report this {kind === "form" ? "form" : "event"}
      </button>
    );
  }

  if (thanks) {
    return <p role="status" className="m-0 rounded-[14px] border p-4 text-center text-[14px] font-bold" style={{ borderColor: p.line, background: p.card }}>{thanks}</p>;
  }

  return (
    <form onSubmit={send} className="grid gap-3 rounded-[16px] border p-4 text-left" style={{ borderColor: p.line, background: p.card }}>
      <h2 className="m-0 text-[16px] font-extrabold">What is wrong with this {kind === "form" ? "form" : "event"}?</h2>
      <fieldset className="m-0 grid gap-1 border-0 p-0">
        <legend className="sr-only">Reason</legend>
        {REASONS.map((r) => (
          <label key={r.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[14px]">
            <input type="radio" name="report-reason" checked={reason === r.id} onChange={() => { setReason(r.id); setError(""); }} style={{ accentColor: p.accent }} className="h-4 w-4 shrink-0" />
            {r.label}
          </label>
        ))}
      </fieldset>
      <textarea aria-label="What happened" placeholder={reason === "other" ? "Tell us what happened" : "Tell us more (optional)"} rows={3} maxLength={1000} required={reason === "other"} value={details} onChange={(e) => setDetails(e.target.value)} className={`${field} py-2.5`} style={{ borderColor: p.line, color: p.ink }} />
      <input aria-label="Your email" type="email" placeholder="Your email (optional)" maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} h-11`} style={{ borderColor: p.line, color: p.ink }} />
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" name="website" />
      {error && <p role="alert" className="m-0 text-[13px] font-bold" style={{ color: p.dark ? "#ff9b9b" : "#b42318" }}>{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="h-11 flex-1 rounded-full text-[14px] font-extrabold disabled:opacity-50" style={{ background: p.ink, color: p.card }}>
          {busy ? "Sending…" : "Send report"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full border px-5 text-[14px] font-bold" style={{ borderColor: p.line }}>Cancel</button>
      </div>
    </form>
  );
}
