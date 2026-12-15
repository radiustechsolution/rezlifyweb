"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { createBook, coverOf, deleteBook, fetchBooks, saveBook, savedAgo, startFromAudio, type SermonBook } from "@/lib/sermon-books";
import type { SiteAudio } from "@/lib/site-audio";
import { Ico } from "../builder/icons";
import { BuilderLoading } from "../builder/BuilderLoading";
import { BookCover } from "./BookCover";
import { studioHref } from "@/lib/studio-host";
import { BookFrame, fieldClass, gradientButton, smallButton } from "./BookFrame";
import { useCoverFonts } from "./BookPreview";
import { RecordingPicker } from "./RecordingPicker";
import { AiBookForm } from "./AiBookForm";

/** The person's books: start one, open one, delete one. */
export function BookWorkspace() {
  const session = useSessionStatus();
  const [books, setBooks] = useState<SermonBook[] | null>(null);
  const [limit, setLimit] = useState(30);
  const [error, setError] = useState("");
  const [making, setMaking] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [busy, setBusy] = useState(false);
  const [from, setFrom] = useState<"text" | "recording" | "ai">("text");
  const [audio, setAudio] = useState<SiteAudio | null>(null);
  const [kind, setKind] = useState<"general" | "memoir" | "teaching" | "sermon">("general");
  useCoverFonts();

  useEffect(() => {
    if (session !== "authenticated") return;
    let live = true;
    fetchBooks().then((r) => { if (live) { setBooks(r.list); setLimit(r.limit); } }).catch((e) => live && setError(e instanceof Error ? e.message : "Your books could not be loaded."));
    return () => { live = false; };
  }, [session]);

  function choose(kind: "text" | "recording" | "ai") {
    setFrom(kind);
    setMaking(true);
    setError("");
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (from === "recording" && !audio) { setError("Choose a recording first."); return; }
    if (from === "text" && !title.trim()) { setError("Give the book a title."); return; }
    setBusy(true);
    setError("");
    try {
      const book = from === "recording"
        ? await startFromAudio({ audioId: audio!.id, title: title.trim(), author: author.trim() })
        : await createBook({ title: title.trim(), author: author.trim() });
      if (kind !== "general") await saveBook(book.id, { settings: { kind } }).catch(() => undefined);
      window.location.assign(`/account/website/books/${book.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The book could not be started.");
      setBusy(false);
    }
  }

  async function remove(book: SermonBook) {
    if (!window.confirm(`Delete "${book.title}"? Its text and cover will be gone for good.`)) return;
    try {
      await deleteBook(book.id);
      setBooks((l) => (l ? l.filter((b) => b.id !== book.id) : l));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The book could not be deleted.");
    }
  }

  if (session === "guest") return <BookFrame title="Books" backHref="/studio" backLabel="Back to Studio" next="/account/website/books">{null}</BookFrame>;
  if (session !== "authenticated") return null;

  return (
    <BookFrame
      title="Books"
      sub="Turn your writing or a talk into a book"
      backHref="/studio"
      backLabel="Back to Studio"
      next="/account/website/books"
      right={<div className="flex items-center gap-2"><a href={studioHref("/account/website/payouts")} className={smallButton}>Get paid</a><button type="button" onClick={() => choose("recording")} className={gradientButton}><Ico name="plus" /><span className="hidden sm:inline">New book</span></button></div>}
    >
      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {error && <p role="alert" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-2.5 text-sm font-semibold">{error}</p>}

          <div role="radiogroup" aria-label="How to start a book" className="grid gap-3 sm:grid-cols-3">
            {([
              ["recording", "mic", "From a recording", "We write the text from your talk or interview, and you check it.", "Quickest"],
              ["text", "clipboard", "Paste the text", "Start from words you already have.", ""],
              ["ai", "spark", "Write with AI", "Describe your idea. AI plans and writes the book, and you check it.", "New"],
            ] as const).map(([key, icon, label, note, tag]) => {
              const on = making && from === key;
              return (
                <button key={key} type="button" role="radio" aria-checked={on} onClick={() => choose(key)} className={cn("rounded-[14px] border p-4 text-left transition-colors", on ? "border-2 border-ink" : "border-line-strong hover:border-ink/40")}>
                  <span className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-[11px] bg-sand text-ink">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
                        {icon === "spark" ? <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /> : icon === "mic" ? <><rect x="9" y="4" width="6" height="9" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></> : <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 12h6M9 16h4" /></>}
                      </svg>
                    </span>
                    {tag && <span className="rounded-full bg-brand-500/10 px-2.5 py-0.5 text-[12px] font-bold text-brand-500 [.builder-dark_&]:text-brand-400">{tag}</span>}
                  </span>
                  <span className="mt-3 block text-[16px] font-extrabold">{label}</span>
                  <span className="mt-0.5 block text-[13px] text-muted">{note}</span>
                </button>
              );
            })}
          </div>

          {making && from === "ai" && <AiBookForm onCancel={() => setMaking(false)} />}

          {making && from !== "ai" && (
            <form ref={formRef} onSubmit={start} className="space-y-3 rounded-[14px] border border-line p-4">
              {from === "recording" && (
                <div className="space-y-1">
                  <p className="m-0 text-[13px] text-muted">Choose a recording. Recordings up to 4 hours long, in English.</p>
                  <RecordingPicker value={audio?.id ?? null} onPick={(a) => { setError(""); setAudio(a); setTitle((t) => t || a.title); }} />
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-[12px] text-muted">Title
                  <input className={cn(fieldClass, "mt-0.5 text-ink")} value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="The title of your book" autoFocus={from === "text"} />
                </label>
                <label className="block text-[12px] text-muted">Author
                  <input className={cn(fieldClass, "mt-0.5 text-ink")} value={author} maxLength={100} onChange={(e) => setAuthor(e.target.value)} placeholder="Your name" />
                </label>
              </div>
              <div>
                <p className="m-0 text-[12px] text-muted">What is this book?</p>
                <div role="radiogroup" aria-label="What is this book?" className="mt-1 grid gap-2 sm:grid-cols-2">
                  {([
                    ["general", "General", "A talk, speech, interview or story"],
                    ["memoir", "Life story", "A memoir, in your own voice"],
                    ["teaching", "Teaching or business", "Lessons, advice, self-help"],
                    ["sermon", "Sermon", "A message or Christian teaching"],
                  ] as const).map(([key, label, note]) => (
                    <button key={key} type="button" role="radio" aria-checked={kind === key} onClick={() => setKind(key)} className={cn("rounded-[12px] border p-3 text-left transition-colors", kind === key ? "border-2 border-ink" : "border-line-strong hover:border-ink/40")}>
                      <span className="block text-[14px] font-extrabold">{label}</span>
                      <span className="mt-0.5 block text-[12px] text-muted">{note}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={busy} className={gradientButton}>{busy ? "Starting…" : from === "recording" ? "Turn into a book" : "Start book"}</button>
                <button type="button" onClick={() => setMaking(false)} className={smallButton}>Cancel</button>
              </div>
            </form>
          )}

          {books === null && !error && <BuilderLoading />}

          {books && books.length > 0 && (
            <>
              <h2 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Your books</h2>
              <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 md:grid-cols-4">
                {books.map((b) => (
                  <li key={b.id} className="group relative">
                    <Link href={`/account/website/books/${b.id}`} className="block">
                      <div className="aspect-[2/3] overflow-hidden rounded-[6px] border border-line-strong shadow-card"><BookCover spec={coverOf(b)} className="block h-full w-full" /></div>
                      <p className="m-0 mt-2 truncate text-[14px] font-bold">{b.title}</p>
                      <p className="m-0 text-[12px] text-muted">{b.words.toLocaleString()} words · {savedAgo(b.updatedAt)}</p>
                    </Link>
                    <button type="button" onClick={() => void remove(b)} aria-label={`Delete ${b.title}`} title="Delete" className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-[8px] border border-line bg-card/90 text-ink opacity-100 hover:bg-sand sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
                      <Ico name="trash" className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="m-0 text-[12px] text-muted">{books.length} of {limit} books.</p>
            </>
          )}
        </div>
      </div>
    </BookFrame>
  );
}
