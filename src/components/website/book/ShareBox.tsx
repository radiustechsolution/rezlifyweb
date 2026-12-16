"use client";

import { useState } from "react";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { saveShare, type BookShare, type SermonBook } from "@/lib/sermon-books";
import { readsText } from "@/lib/public-book";
import { smallButton } from "./BookFrame";
import { ReviewsManage } from "./ReviewsManage";

const toggle = (on: boolean) =>
  `relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-line-strong transition-colors ${on ? "bg-brand-500" : "bg-card"}`;
const knob = (on: boolean) => `inline-block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${on ? "translate-x-[22px]" : "translate-x-[2px]"} ${on ? "" : "border border-line-strong"}`;

/** Share a published book: a link that opens a reader on any phone, an optional PIN, and whether readers may download the PDF. */
export function ShareBox({ book, onChange }: { book: SermonBook; onChange: (share: BookShare) => void }) {
  const share = book.share;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [renew, setRenew] = useState(false);
  if (!share) return null;

  const link = share.token ? `${MAIN_ORIGIN}/read/${share.token}` : "";

  async function change(c: Parameters<typeof saveShare>[1], done = "") {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const saved = await saveShare(book.id, c);
      if (saved.share) onChange(saved.share);
      if (done) setNote(done);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "That could not be saved.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNote("Link copied.");
    } catch {
      setNote("Press and hold the link to copy it.");
    }
  }

  async function setThePin() {
    if (!/^\d{4}$/.test(pin)) {
      setError("The PIN must be 4 digits.");
      return;
    }
    if (await change({ pin }, "PIN saved. Tell your readers the PIN along with the link.")) setPin("");
  }

  return (
    <section className="space-y-3 rounded-[14px] border border-line p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-[15px] font-extrabold">Share link</h2>
          <p className="m-0 text-[13px] text-muted">Anyone with the link can read the book on their phone. Turn it off any time.</p>
          {readsText(book.reads) && <p className="m-0 mt-0.5 text-[13px] font-semibold text-ink">{readsText(book.reads)}</p>}
        </div>
        <button type="button" role="switch" aria-checked={share.enabled} aria-label="Share link on" disabled={busy} onClick={() => void change({ enabled: !share.enabled })} className={toggle(share.enabled)}>
          <span className={knob(share.enabled)} />
        </button>
      </div>

      {share.enabled && link && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input readOnly value={link} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="h-9 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-[13px] text-ink" />
            <button type="button" onClick={() => void copy()} className={smallButton}>Copy</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`${book.title}: ${link}`)}`} target="_blank" rel="noopener noreferrer" className={smallButton}>WhatsApp</a>
          </div>

          {!book.hasPrint && <p className="m-0 text-[13px] text-muted">Make the print covers above first, so readers see your cover on the first screen.</p>}

          <div className="space-y-1.5">
            <div className="text-[13px] font-semibold">PIN {share.hasPin ? <span className="font-normal text-muted">(on)</span> : <span className="font-normal text-muted">(off, anyone with the link can read)</span>}</div>
            <div className="flex flex-wrap gap-2">
              <input value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }} inputMode="numeric" autoComplete="off" placeholder="4 digits" aria-label="PIN" className="h-9 w-28 rounded-[10px] border border-line-strong bg-card px-3 text-[13px] tracking-widest text-ink" />
              <button type="button" disabled={busy} onClick={() => void setThePin()} className={smallButton}>{share.hasPin ? "Change PIN" : "Set PIN"}</button>
              {share.hasPin && <button type="button" disabled={busy} onClick={() => void change({ pin: "" }, "PIN removed.")} className={smallButton}>Remove PIN</button>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="free-chapters" className="block text-[13px] font-semibold">What readers can read for free</label>
            {book.chapters.length >= 1 || share.freeChapters != null ? (
              <select
                id="free-chapters"
                value={share.freeChapters ?? ""}
                disabled={busy}
                onChange={(e) => void change({ freeChapters: e.target.value === "" ? null : Number(e.target.value) }, e.target.value === "" ? "The whole book is open to readers." : e.target.value === "0" ? "Nothing is free. Readers will only see a Buy button." : "Readers will read these chapters, then see a Buy button.")}
                className="h-9 w-full rounded-[10px] border border-line-strong bg-card px-2 text-[13px] text-ink sm:w-auto"
              >
                <option value="">The whole book</option>
                <option value="0">None, readers buy first</option>
                {Array.from({ length: Math.min(20, Math.max(book.chapters.length - 1, share.freeChapters ?? 0)) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n === 1 ? "The first chapter only" : `The first ${n} chapters`}</option>
                ))}
              </select>
            ) : (
              <p className="m-0 text-[13px] text-muted">Split your book into two or more chapters to offer a free sample.</p>
            )}
            {share.freeChapters === 0 && <p className="m-0 text-[13px] text-muted">Nothing is free to read, and the PDF is off. Readers buy the book from your Buy button.</p>}
            {share.freeChapters != null && share.freeChapters > 0 && <p className="m-0 text-[13px] text-muted">The PDF is off while only part of the book is free. Readers buy the full book from your Buy button.</p>}
          </div>

          <label className="flex items-start gap-2 text-[13px]">
            <input type="checkbox" checked={share.allowPdf} disabled={busy || share.freeChapters != null} onChange={(e) => void change({ allowPdf: e.target.checked })} className="mt-0.5" />
            <span>Let readers download the PDF <span className="text-muted">(they will also need the PIN, if you set one)</span></span>
          </label>

          <div>
            {!renew ? (
              <button type="button" onClick={() => setRenew(true)} className="text-[13px] font-semibold text-muted underline">Make a new link</button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span>The old link will stop working.</span>
                <button type="button" disabled={busy} onClick={() => { setRenew(false); void change({ newLink: true }, "New link made. Share this one from now on."); }} className={smallButton}>Make new link</button>
                <button type="button" onClick={() => setRenew(false)} className={smallButton}>Keep old link</button>
              </div>
            )}
          </div>
        </div>
      )}

      {share.enabled && <ReviewsManage bookId={book.id} />}
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
      {note && <p role="status" className="m-0 text-[13px] text-muted">{note}</p>}
    </section>
  );
}
