"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { chapterAi, type ChapterAiMode } from "@/lib/book-chapter-ai";
import type { BookChapter } from "@/lib/book-pages";
import { fieldClass, smallButton } from "./BookFrame";

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const lastWords = (t: string, n: number) => t.trim().split(/\s+/).filter(Boolean).slice(-n).join(" ");
const firstWords = (t: string, n: number) => t.trim().split(/\s+/).filter(Boolean).slice(0, n).join(" ");

const LENGTHS: [string, number][] = [["Short", 450], ["Medium", 800], ["Long", 1300]];

const TASKS: { mode: ChapterAiMode; label: string; hint: string }[] = [
  { mode: "improve", label: "Improve the writing", hint: "Fixes spelling and smooths sentences. Keeps your ideas and your words where they work." },
  { mode: "shorten", label: "Make it shorter", hint: "Cuts repetition and side points. Keeps the main ideas." },
  { mode: "clearer", label: "Make it clearer", hint: "Plainer words and shorter sentences. Same ideas, same order." },
  { mode: "scripture", label: "Add scripture", hint: "Adds one to three verses from the King James Bible where they fit. Nothing else changes." },
];

/** Asks the AI to write the chapter being edited, or to rework it. The AI's version is only shown: the author chooses to use it, and can undo. */
export function ChapterAi({ chapters, index, bookTitle, onUse }: { chapters: BookChapter[]; index: number; bookTitle: string; onUse: (body: string) => void }) {
  const cur = chapters[index];
  const empty = words(cur.body) < 20;
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [len, setLen] = useState(1);
  const [busy, setBusy] = useState<ChapterAiMode | null>(null);
  const [result, setResult] = useState<{ mode: ChapterAiMode; text: string } | null>(null);
  const [note, setNote] = useState("");
  const [undo, setUndo] = useState<string | null>(null);

  async function run(mode: ChapterAiMode) {
    if (busy) return;
    setBusy(mode);
    setNote("");
    setUndo(null);
    try {
      const text = await chapterAi({
        mode,
        title: cur.title,
        notes: mode === "write" ? notes : "",
        body: mode === "write" ? "" : cur.body,
        book_title: bookTitle,
        outline: chapters.map((c) => c.title || "Untitled chapter"),
        position: index + 1,
        before: lastWords(chapters[index - 1]?.body ?? "", 250),
        after: firstWords(chapters[index + 1]?.body ?? "", 120),
        target: LENGTHS[len][1],
      });
      setResult({ mode, text });
    } catch (e) {
      setNote(e instanceof Error ? e.message : "The AI could not do that just now. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  function use() {
    if (!result) return;
    setUndo(cur.body);
    onUse(result.text);
    setResult(null);
    setNote("The chapter now has the AI's version.");
  }

  function undoUse() {
    if (undo === null) return;
    onUse(undo);
    setUndo(null);
    setNote("Your own text is back.");
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cn(smallButton, empty && !open && "border-brand-500/40 text-brand-500")}>
          {empty ? "Write this chapter with AI" : "AI help"}
        </button>
        {undo !== null && <button type="button" onClick={undoUse} className={smallButton}>Undo</button>}
        {note && <span role="status" className="text-[13px] font-semibold text-ink">{note}</span>}
      </div>

      {open && !result && (
        <div className="space-y-2.5 rounded-[12px] border border-line p-3">
          {empty ? (
            <>
              <label className="block text-[12px] text-muted">What should this chapter cover? A few points or sentences is enough.
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={4000} placeholder="For example: how grace reaches people who feel they have failed; the story of the prodigal son; what to do this week" className={cn(fieldClass, "mt-1 h-auto py-2 text-[14px] leading-relaxed text-ink")} />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] text-muted">Length</span>
                {LENGTHS.map(([label, n], i) => (
                  <button key={label} type="button" aria-pressed={len === i} onClick={() => setLen(i)} className={cn(smallButton, len === i && "border-ink/50 bg-brand-500/10")}>{label} · about {n}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={busy !== null || (!notes.trim() && !cur.title.trim())} onClick={() => void run("write")} className={cn(smallButton, "border-transparent bg-brand-500 text-white hover:bg-brand-500/90")}>{busy === "write" ? "Writing…" : "Write chapter"}</button>
                <span className="text-[12px] text-muted">It uses the chapter title, your notes and the chapters around it. You see it before it goes in.</span>
              </div>
            </>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {TASKS.map((t) => (
                <li key={t.mode}>
                  <button type="button" disabled={busy !== null} onClick={() => void run(t.mode)} className="w-full rounded-[12px] border border-line-strong bg-card p-3 text-left hover:border-ink/40 disabled:opacity-40">
                    <span className="block text-[14px] font-extrabold text-ink">{busy === t.mode ? "Working on it…" : t.label}</span>
                    <span className="mt-0.5 block text-[12.5px] text-muted">{t.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {result && (
        <div className="space-y-2 rounded-[12px] border border-line-strong p-3">
          <p className="m-0 text-[13px] font-semibold text-ink">
            {result.mode === "write" ? `The AI wrote ${words(result.text).toLocaleString()} words.` : `${words(cur.body).toLocaleString()} words became ${words(result.text).toLocaleString()}.`} Read it, then choose.
          </p>
          <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-[10px] border border-line bg-card p-3 text-[14px] leading-relaxed text-ink">{result.text}</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={use} className={cn(smallButton, "border-transparent bg-brand-500 text-white hover:bg-brand-500/90")}>{result.mode === "write" ? "Use this chapter" : "Use this version"}</button>
            <button type="button" disabled={busy !== null} onClick={() => void run(result.mode)} className={smallButton}>{busy ? "Working on it…" : "Try again"}</button>
            <button type="button" onClick={() => setResult(null)} className={smallButton}>Keep mine</button>
          </div>
        </div>
      )}
    </div>
  );
}
