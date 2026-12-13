"use client";

import { Fragment, useState } from "react";
import { cn } from "@/lib/utils";
import type { TidyDraft } from "@/lib/sermon-books";
import { gradientButton, smallButton } from "./BookFrame";

const wc = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

/** Text with the doubtful words (between ⟦ ⟧) picked out, so the author sees what to check. */
export function Marked({ text }: { text: string }) {
  const parts = text.split(/(⟦[^⟧]*⟧)/u);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("⟦") ? <mark key={i} className="rounded bg-amber-200/70 px-0.5 text-ink dark:bg-amber-400/25">{p.slice(1, -1)}</mark> : <Fragment key={i}>{p}</Fragment>,
      )}
    </>
  );
}

/** What the AI tidy made, set beside the author's own text. Nothing changes until "Use the tidied text". */
export function TidyReview({ draft, busy, error, onUse, onKeep }: { draft: TidyDraft; busy: boolean; error: string; onUse: () => void; onKeep: () => void }) {
  const [open, setOpen] = useState(0);
  const chapter = draft.chapters[Math.min(open, draft.chapters.length - 1)];
  const removed = Math.max(0, draft.wordsBefore - draft.wordsAfter);
  const isBook = (draft.strength as string) === "book";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <header className="space-y-1">
        <h2 className="m-0 text-[18px] font-extrabold">{isBook ? "Your book is ready" : "Your tidied text is ready"}</h2>
        <p className="m-0 text-sm text-muted">Nothing has changed in your book yet. Look it over, then choose.</p>
      </header>

      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
        <Stat label="Words before" value={draft.wordsBefore.toLocaleString()} />
        <Stat label="Words now" value={draft.wordsAfter.toLocaleString()} note={removed > 0 ? `${removed.toLocaleString()} fewer` : undefined} />
        <Stat label="Chapters" value={String(draft.chapters.length)} />
        <Stat label="To check" value={String(draft.doubts)} note={draft.doubts ? "marked in yellow" : "none marked"} />
      </ul>

      {(draft.quotes ?? 0) > 0 && (
        <p role="status" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-3 text-[13px]">
          {draft.quotes === 1 ? "One line was" : `${draft.quotes} lines were`} marked as worth quoting. {draft.quotes === 1 ? "It appears" : "They appear"} as a set-apart quote after the paragraph {draft.quotes === 1 ? "it comes" : "they come"} from, in the book, the reader and the PDF. Every one is copied word for word from the text. Delete the &gt; at the start of a line to turn it back into normal text.
        </p>
      )}

      {(draft.scriptures ?? 0) > 0 && (
        <p role="status" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-3 text-[13px]">
          {draft.scriptures === 1 ? "One Bible passage was" : `${draft.scriptures} Bible passages were`} put in from the King James Version, where the preacher opened {draft.scriptures === 1 ? "it" : "them"}, with the reference after each. The talk around {draft.scriptures === 1 ? "it was" : "them was"} tightened. Read it to be sure it still says what the preacher meant.
        </p>
      )}

      {draft.fallbacks > 0 && (
        <p role="status" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-2.5 text-[13px]">
          {draft.fallbacks === 1 ? "One part" : `${draft.fallbacks} parts`} could not be tidied by the AI, so {draft.fallbacks === 1 ? "it was" : "they were"} only cleaned of repeats and fillers. Read {draft.fallbacks === 1 ? "it" : "them"} with care.
        </p>
      )}

      {draft.samples.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Before and after</h3>
          {draft.samples.map((s, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-[12px] border border-line p-3">
                <p className="m-0 mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">Your text</p>
                <p className="m-0 text-[13px] leading-relaxed text-muted">{s.before}</p>
              </div>
              <div className="rounded-[12px] border border-brand-500/40 bg-brand-500/5 p-3">
                <p className="m-0 mb-1 text-[11px] font-bold uppercase tracking-wide text-brand-500">Tidied</p>
                <p className="m-0 text-[13px] leading-relaxed"><Marked text={s.after} /></p>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-2.5">
        <h3 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Chapters</h3>
        <div className="grid gap-3 md:grid-cols-[230px_1fr]">
          <ul className="m-0 flex list-none gap-1.5 overflow-x-auto p-0 md:flex-col md:overflow-visible" aria-label="Tidied chapters">
            {draft.chapters.map((c, i) => (
              <li key={c.id} className="shrink-0 md:shrink">
                <button type="button" onClick={() => setOpen(i)} aria-current={i === open ? "true" : undefined} className={cn("w-44 truncate rounded-[10px] border px-3 py-2 text-left text-[13px] font-semibold md:w-full", i === open ? "border-brand-500 bg-brand-500/10 text-brand-500" : "border-line-strong text-ink hover:bg-sand")}>
                  <span className="mr-1.5 text-muted">{i + 1}</span>{c.title || "Untitled chapter"}
                </button>
              </li>
            ))}
          </ul>
          {chapter && (
            <div className="max-h-[46vh] overflow-y-auto rounded-[12px] border border-line p-4">
              <p className="m-0 mb-2 text-[12px] text-muted">{wc(chapter.body).toLocaleString()} words</p>
              {chapter.body.split(/\n\s*\n/).map((p, i) => p.startsWith("> ") ? <blockquote key={i} className="m-0 mb-3 border-l-2 border-brand-500 pl-3 text-[14px] italic leading-relaxed"><Marked text={p.slice(2)} /></blockquote> : <p key={i} className="m-0 mb-3 text-[14px] leading-relaxed"><Marked text={p} /></p>)}
            </div>
          )}
        </div>
      </section>

      {(draft.title || draft.blurb) && (
        <section className="space-y-1.5 rounded-[12px] border border-line p-4 text-[13px]">
          <h3 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Suggestions</h3>
          {draft.title && <p className="m-0"><span className="text-muted">A title: </span><span className="font-semibold">{draft.title}</span>. <span className="text-muted">Your own title stays as it is.</span></p>}
          {draft.blurb && <p className="m-0"><span className="text-muted">For the back cover: </span>{draft.blurb} <span className="text-muted">(Used only if your back cover is empty.)</span></p>}
        </section>
      )}

      {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={onUse} className={gradientButton}>{busy ? "Working…" : isBook ? "Use this book" : "Use the tidied text"}</button>
        <button type="button" disabled={busy} onClick={onKeep} className={smallButton}>Keep my text</button>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <li className="rounded-[12px] border border-line p-3">
      <p className="m-0 text-[11px] font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className="m-0 text-[20px] font-extrabold leading-tight">{value}</p>
      {note && <p className="m-0 text-[12px] text-muted">{note}</p>}
    </li>
  );
}
