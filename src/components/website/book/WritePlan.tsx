"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { PlanChapter, WriteChoices, WritePlan as Plan } from "@/lib/book-writing";
import { gradientButton, smallButton } from "./BookFrame";

const wc = (n: number) => n.toLocaleString();

/** The chapter plan for "Write it as a book". The author can rename, reorder and remove chapters, and chooses how it is written. */
export function WritePlan({ plan, busy, error, onWrite, onCancel, fromIdea = false, onReplan }: { plan: Plan; busy: boolean; error: string; onWrite: (choices: WriteChoices) => void; onCancel: () => void; /** The book was started from an idea, not a recording. */ fromIdea?: boolean; onReplan?: () => void }) {
  const [chapters, setChapters] = useState<PlanChapter[]>(plan.chapters);
  const [scripture, setScripture] = useState(false);
  const [length, setLength] = useState<"shorter" | "fuller">("fuller");

  const rename = (i: number, title: string) => setChapters((list) => list.map((c, n) => (n === i ? { ...c, title } : c)));
  const move = (i: number, by: -1 | 1) =>
    setChapters((list) => {
      const next = [...list];
      const [c] = next.splice(i, 1);
      next.splice(i + by, 0, c);
      return next;
    });
  const remove = (i: number) => setChapters((list) => list.filter((_, n) => n !== i));

  const used = new Set(chapters.flatMap((c) => c.sources));
  const left = plan.parts - used.size;
  const ready = chapters.length > 0 && chapters.every((c) => c.title.trim() !== "");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="space-y-1">
        <h2 className="m-0 text-[18px] font-extrabold">Here is how your book can be arranged</h2>
        <p className="m-0 text-sm text-muted">{fromIdea ? "Nothing has been written yet. Rename, move or remove chapters, then choose how to write it. You will read the result and decide before it becomes your book." : "Nothing has been written yet. Rename, move or remove chapters, then choose how to write it. Your own text stays as it is until you accept the result."}</p>
      </header>

      {(plan.title || plan.subtitle) && (
        <p className="m-0 rounded-[12px] border border-line p-3 text-[13px]">
          <span className="text-muted">A title for the book: </span><span className="font-semibold">{plan.title}</span>
          {plan.subtitle && <span className="text-muted">, {plan.subtitle}</span>}
          {!fromIdea && <span className="text-muted">. Your own title stays as it is.</span>}
        </p>
      )}

      <ol className="m-0 list-none space-y-2.5 p-0">
        {chapters.map((c, i) => (
          <li key={i} className="space-y-2 rounded-[12px] border border-line bg-card p-3">
            <div className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-center text-[13px] font-bold text-muted">{i + 1}</span>
              <input aria-label={`Chapter ${i + 1} title`} value={c.title} maxLength={90} disabled={busy} onChange={(e) => rename(i, e.target.value)} className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-[14px] font-semibold focus:border-ink/40 focus:outline-none" />
              <button type="button" className={smallButton} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move chapter up">↑</button>
              <button type="button" className={smallButton} disabled={busy || i === chapters.length - 1} onClick={() => move(i, 1)} aria-label="Move chapter down">↓</button>
              <button type="button" className={smallButton} disabled={busy || chapters.length === 1} onClick={() => remove(i)}>Remove</button>
            </div>
            {c.points.length > 0 && (
              <ul className="m-0 list-disc space-y-0.5 pl-12 text-[13px] text-muted">
                {c.points.map((p, n) => <li key={n}>{p}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ol>

      {!fromIdea && left > 0 && (
        <p role="status" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-2.5 text-[13px]">
          {left === 1 ? "One part" : `${left} parts`} of your talk would be left out, because the chapters that used {left === 1 ? "it were" : "them were"} removed.
        </p>
      )}

      <section className="space-y-3 rounded-[12px] border border-line p-4">
        <h3 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">How should it be written</h3>
        <div role="radiogroup" aria-label="Length" className="grid gap-2 sm:grid-cols-2">
          {([["fuller", "Fuller", "Keeps most of what was said, written as a book."], ["shorter", "Shorter", "About half the length: the main points and stories."]] as const).map(([key, name, hint]) => (
            <button key={key} type="button" role="radio" aria-checked={length === key} disabled={busy} onClick={() => setLength(key)} className={cn("rounded-[12px] border p-3 text-left", length === key ? "border-brand-500 bg-brand-500/10" : "border-line-strong hover:bg-sand")}>
              <span className="block text-[14px] font-bold">{name}</span>
              <span className="block text-[13px] text-muted">{fromIdea ? (key === "fuller" ? "Full chapters, at the length you chose." : "Tighter chapters, about 70% of that length.") : hint}</span>
            </button>
          ))}
        </div>
        <label className={cn("flex cursor-pointer items-start gap-3", fromIdea && "hidden")}>
          <input type="checkbox" checked={scripture} disabled={busy} onChange={(e) => setScripture(e.target.checked)} className="mt-1 size-4 accent-[#0a7a55]" />
          <span className="text-[13px]">
            <span className="block text-[14px] font-bold">Add supporting Bible verses</span>
            <span className="block text-muted">Off: only the verses the preacher read or quoted are put in. On: the AI may add up to three more per chapter that teach the same point. They are copied from the King James Version, and you should check that each one fits.</span>
          </span>
        </label>
      </section>

      <p className="m-0 text-[13px] text-muted">{fromIdea ? "Writing a whole book can take 10 minutes or more." : `Writing about ${wc(plan.words)} words into chapters can take several minutes.`} You can leave this page and come back.</p>

      {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || !ready} onClick={() => onWrite({ scripture, length, chapters })} className={gradientButton}>{busy ? "Starting…" : "Write the book"}</button>
        <button type="button" disabled={busy} onClick={onCancel} className={smallButton}>{fromIdea ? "Discard plan" : "Keep my text"}</button>
        {fromIdea && onReplan && <button type="button" disabled={busy} onClick={onReplan} className={smallButton}>Plan again</button>}
      </div>
    </div>
  );
}
