"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IDEA_KINDS, IDEA_LENGTHS, IDEA_TONES, startIdeaBook } from "@/lib/book-ideas";
import { fieldClass, gradientButton, smallButton } from "./BookFrame";

/** "Write with AI": the author describes the book; the AI plans it, and the plan opens in the book editor for them to change. */
export function AiBookForm({ onCancel }: { onCancel: () => void }) {
  const [kind, setKind] = useState("story");
  const [idea, setIdea] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("warm");
  const [length, setLength] = useState("standard");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = IDEA_KINDS.find((k) => k.key === kind) ?? IDEA_KINDS[0];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (idea.trim().length < 15) { setError("Tell us a little more about the book: at least a sentence."); return; }
    setBusy(true);
    setError("");
    try {
      const book = await startIdeaBook({ kind, idea: idea.trim(), title: title.trim(), author: author.trim(), audience: audience.trim(), tone, length });
      window.location.assign(`/account/website/books/${book.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The book could not be started.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-[14px] border border-line p-4">
      <div>
        <label htmlFor="ai-kind" className="block text-[12px] text-muted">What kind of book is it?</label>
        <select id="ai-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={cn(fieldClass, "mt-0.5 text-ink")}>
          {IDEA_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
        </select>
        <p className="m-0 mt-1 text-[12px] text-muted">{current.note}</p>
      </div>

      <div>
        <label htmlFor="ai-idea" className="block text-[12px] text-muted">What is the book about?</label>
        <textarea id="ai-idea" value={idea} maxLength={2000} rows={5} onChange={(e) => setIdea(e.target.value)} placeholder={current.example} className={cn(fieldClass, "mt-0.5 h-auto min-h-[120px] resize-y py-2 text-ink")} />
        <p className="m-0 mt-1 flex justify-between gap-3 text-[12px] text-muted">
          <span>{kind === "memoir" ? "Write the real events, names and places. The AI will not invent any." : "The more you tell it, the better the book. Say who it is for and what you want readers to gain."}</span>
          <span className="shrink-0">{idea.length}/2000</span>
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[12px] text-muted">Title (optional)
          <input className={cn(fieldClass, "mt-0.5 text-ink")} value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="Leave empty and the AI suggests one" />
        </label>
        <label className="block text-[12px] text-muted">Author
          <input className={cn(fieldClass, "mt-0.5 text-ink")} value={author} maxLength={100} onChange={(e) => setAuthor(e.target.value)} placeholder="Your name" />
        </label>
        <label className="block text-[12px] text-muted">Who will read it? (optional)
          <input className={cn(fieldClass, "mt-0.5 text-ink")} value={audience} maxLength={200} onChange={(e) => setAudience(e.target.value)} placeholder="For example: university students in Nigeria" />
        </label>
        <label className="block text-[12px] text-muted">Tone
          <select className={cn(fieldClass, "mt-0.5 text-ink")} value={tone} onChange={(e) => setTone(e.target.value)}>
            {IDEA_TONES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </label>
      </div>

      <div>
        <p className="m-0 text-[12px] text-muted">How long?</p>
        <div role="radiogroup" aria-label="How long?" className="mt-1 grid grid-cols-3 gap-2">
          {IDEA_LENGTHS.map((l) => (
            <button key={l.key} type="button" role="radio" aria-checked={length === l.key} onClick={() => setLength(l.key)} className={cn("rounded-[12px] border p-3 text-left transition-colors", length === l.key ? "border-2 border-ink" : "border-line-strong hover:border-ink/40")}>
              <span className="block text-[14px] font-extrabold">{l.label}</span>
              <span className="mt-0.5 block text-[12px] text-muted">{l.note}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="m-0 rounded-[10px] bg-sand px-3 py-2 text-[12px] text-muted">You will see the chapter plan first and can change it before anything is written. AI can make mistakes: for health, travel, study and money books, check the facts before you publish. The book is marked as written with AI. You can start 3 books with AI a day.</p>

      {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={gradientButton}>{busy ? "Starting…" : "Plan my book"}</button>
        <button type="button" onClick={onCancel} disabled={busy} className={smallButton}>Cancel</button>
      </div>
    </form>
  );
}
