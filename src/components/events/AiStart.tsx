"use client";

import { useState } from "react";
import { createEvent, uploadImage, type OwnerEvent } from "@/lib/events";
import { shrinkImage } from "@/lib/shrink-image";
/** The draft the API sends back, in the shape POST /api/me/events takes. */
export type AiDraft = {
  subtitle?: string;
  description?: string;
  venue?: string;
  city?: string;
  is_online?: boolean;
  starts_at?: string;
  ends_at?: string;
  tickets?: { name: string; price_naira: number }[];
  questions?: { label: string; type: "text" | "long" | "choice" | "checkboxes"; required: boolean; options: string[] }[];
};

type Props = {
  /** Creating: a new draft is made from the answer. */
  onMade?: (event: OwnerEvent, message: string) => Promise<void>;
  /** Inside an event or form: the answer goes into the page being edited. Returns what to tell the organiser. */
  editing?: { kind: "event" | "form"; title: string; hasPhoto: boolean; onFill: (draft: AiDraft, notes: string[], photo: File | null) => Promise<string> };
};

import { area, btn, card, input, label, primary, problem } from "./ui";
import { offerTopUp } from "@/lib/ai-top-up";

/**
 * "Fill with AI": a flyer and/or a few words become a draft event or form. It is only a draft: the organiser checks it
 * and publishes it themselves.
 */
export function AiStart({ onMade, editing }: Props) {
  const [open, setOpen] = useState(false);
  const [picked, setKind] = useState<"event" | "form">("event");
  const kind = editing?.kind ?? picked;
  const [done, setDone] = useState("");
  const [words, setWords] = useState("");
  const [flyer, setFlyer] = useState<File | null>(null);
  const [useAsHeader, setUseAsHeader] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Inside an event, its name is already something to work from.
  const about = [editing?.title.trim(), words.trim()].filter(Boolean).join(". ").slice(0, 800);
  const header = useAsHeader && !editing?.hasPhoto;
  const ready = flyer !== null || about.length >= 8;

  async function fill() {
    setBusy(true);
    setError("");
    setDone("");
    try {
      const photo = flyer ? await shrinkImage(flyer) : null;
      const form = new FormData();
      form.append("kind", kind);
      if (about.length >= 8) form.append("words", about);
      if (photo) form.append("flyer", photo);
      const res = await fetch("/api/me/event-ai", { method: "POST", body: form, headers: { Accept: "application/json" } });
      const body = await res.json().catch(() => null);
      if (!res.ok) offerTopUp(body);
      if (!res.ok) throw new Error((Object.values(body?.errors ?? {}) as string[][])[0]?.[0] ?? body?.message ?? "We couldn't fill it in. Please try again.");

      if (editing) {
        setDone(await editing.onFill(body.data as AiDraft, body.notes as string[], header ? photo : null));
        setFlyer(null);
        return;
      }

      const made = await createEvent(body.data);
      let message = `Saved as a draft. Read it through before you publish. ${(body.notes as string[]).join(" ")}`;
      if (photo && header) {
        try {
          await uploadImage(made.id, "banner", photo);
        } catch {
          message += " Your flyer did not upload, so add it under Header photo.";
        }
      }
      setOpen(false);
      setWords("");
      setFlyer(null);
      await onMade?.(made, message.trim());
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" className={btn} onClick={() => setOpen(true)}>✨ Fill with AI</button>
        <span className="text-[13px] text-muted">{editing ? "Fill what is still empty, from your flyer or a few words." : "Start from your flyer or a few words."}</span>
      </div>
    );
  }

  return (
    <div className={`${card} grid gap-3`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-[15px] font-extrabold">Fill with AI</h2>
          <p className="m-0 mt-1 text-[13px] text-muted">Add your flyer, a few words, or both. {editing ? "We fill only what is still empty, and nothing is saved until you press Save." : "We fill in a draft for you to check."} Dates, venues and prices are only taken from what you give us. 5 a day.</p>
        </div>
        <button type="button" onClick={() => { setOpen(false); setError(""); }} className="shrink-0 text-sm font-semibold text-muted hover:text-ink">Close</button>
      </div>
      {!editing && (
        <label className={label}>What to make
          <select value={kind} onChange={(e) => setKind(e.target.value as "event" | "form")} className={input}>
            <option value="event">Event</option>
            <option value="form">Form</option>
          </select>
        </label>
      )}
      <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-[12px] border-2 border-dashed border-line-strong px-3 py-3 text-center text-sm font-bold [overflow-wrap:anywhere] focus-within:border-brand-500">
        {flyer ? `${flyer.name} (tap to change)` : "+ Add your flyer (optional)"}
        <input type="file" className="sr-only" aria-label="Your flyer" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={(e) => { setFlyer(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      </label>
      {flyer && !editing?.hasPhoto && (
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" className="size-5 shrink-0 accent-brand-500" checked={useAsHeader} onChange={(e) => setUseAsHeader(e.target.checked)} />
          Use the flyer as the header photo
        </label>
      )}
      <label className={label}>Tell us about it{flyer ? " (optional)" : ""}
        <textarea className={area} rows={4} maxLength={800} value={words} onChange={(e) => setWords(e.target.value)} placeholder="Youth leadership summit in Akure, 14 March at 10am, free entry" />
      </label>
      {done && <p role="status" className="m-0 rounded-[12px] bg-brand-500/10 px-4 py-3 text-sm font-bold">{done}</p>}
      {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
      <button type="button" className={`${primary} justify-self-start`} disabled={busy || !ready} onClick={() => void fill()}>{busy ? "Filling it in…" : "Fill it in"}</button>
      <p className="m-0 text-[12px] text-muted">Your flyer and words are read by an AI service.</p>
    </div>
  );
}
