"use client";

import { useState } from "react";
import { createEvent, uploadImage, type OwnerEvent } from "@/lib/events";
import { shrinkImage } from "@/lib/shrink-image";
import { area, btn, card, input, label, primary, problem } from "./ui";

/**
 * "Fill with AI": a flyer and/or a few words become a draft event or form. It is only a draft: the organiser checks it
 * and publishes it themselves.
 */
export function AiStart({ onMade }: { onMade: (event: OwnerEvent, message: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"event" | "form">("event");
  const [words, setWords] = useState("");
  const [flyer, setFlyer] = useState<File | null>(null);
  const [useAsHeader, setUseAsHeader] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = flyer !== null || words.trim().length >= 8;

  async function fill() {
    setBusy(true);
    setError("");
    try {
      const photo = flyer ? await shrinkImage(flyer) : null;
      const form = new FormData();
      form.append("kind", kind);
      if (words.trim()) form.append("words", words.trim());
      if (photo) form.append("flyer", photo);
      const res = await fetch("/api/me/event-ai", { method: "POST", body: form, headers: { Accept: "application/json" } });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error((Object.values(body?.errors ?? {}) as string[][])[0]?.[0] ?? body?.message ?? "We couldn't fill it in. Please try again.");

      const made = await createEvent(body.data);
      let message = `Saved as a draft. Read it through before you publish. ${(body.notes as string[]).join(" ")}`;
      if (photo && useAsHeader) {
        try {
          await uploadImage(made.id, "banner", photo);
        } catch {
          message += " Your flyer did not upload, so add it under Header photo.";
        }
      }
      setOpen(false);
      setWords("");
      setFlyer(null);
      await onMade(made, message.trim());
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" className={btn} onClick={() => setOpen(true)}>✨ Fill with AI</button>
        <span className="text-[13px] text-muted">Start from your flyer or a few words.</span>
      </div>
    );
  }

  return (
    <div className={`${card} mt-3 grid gap-3`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-[15px] font-extrabold">Fill with AI</h2>
          <p className="m-0 mt-1 text-[13px] text-muted">Add your flyer, a few words, or both. We fill in a draft for you to check. Dates, venues and prices are only taken from what you give us. 5 a day.</p>
        </div>
        <button type="button" onClick={() => { setOpen(false); setError(""); }} className="shrink-0 text-sm font-semibold text-muted hover:text-ink">Close</button>
      </div>
      <label className={label}>What to make
        <select value={kind} onChange={(e) => setKind(e.target.value as "event" | "form")} className={input}>
          <option value="event">Event</option>
          <option value="form">Form</option>
        </select>
      </label>
      <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-[12px] border-2 border-dashed border-line-strong px-3 py-3 text-center text-sm font-bold [overflow-wrap:anywhere] focus-within:border-brand-500">
        {flyer ? `${flyer.name} (tap to change)` : "+ Add your flyer (optional)"}
        <input type="file" className="sr-only" aria-label="Your flyer" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={(e) => { setFlyer(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      </label>
      {flyer && (
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" className="size-5 shrink-0 accent-brand-500" checked={useAsHeader} onChange={(e) => setUseAsHeader(e.target.checked)} />
          Use the flyer as the header photo
        </label>
      )}
      <label className={label}>Tell us about it{flyer ? " (optional)" : ""}
        <textarea className={area} rows={4} maxLength={800} value={words} onChange={(e) => setWords(e.target.value)} placeholder="Youth leadership summit in Akure, 14 March at 10am, free entry" />
      </label>
      {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
      <button type="button" className={`${primary} justify-self-start`} disabled={busy || !ready} onClick={() => void fill()}>{busy ? "Filling it in…" : "Fill it in"}</button>
      <p className="m-0 text-[12px] text-muted">Your flyer and words are read by an AI service.</p>
    </div>
  );
}
