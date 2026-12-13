"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { createBook, coverOf, deleteBook, fetchBooks, savedAgo, startFromAudio, type SermonBook } from "@/lib/sermon-books";
import type { SiteAudio } from "@/lib/site-audio";
import { Ico } from "../builder/icons";
import { BuilderLoading } from "../builder/BuilderLoading";
import { BookCover } from "./BookCover";
import { BookFrame, fieldClass, gradientButton, smallButton } from "./BookFrame";
import { useCoverFonts } from "./BookPreview";
import { RecordingPicker } from "./RecordingPicker";

/** The person's sermon books: start one, open one, delete one. */
export function BookWorkspace() {
  const session = useSessionStatus();
  const [books, setBooks] = useState<SermonBook[] | null>(null);
  const [limit, setLimit] = useState(30);
  const [error, setError] = useState("");
  const [making, setMaking] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [busy, setBusy] = useState(false);
  const [from, setFrom] = useState<"text" | "recording">("text");
  const [audio, setAudio] = useState<SiteAudio | null>(null);
  useCoverFonts();

  useEffect(() => {
    if (session !== "authenticated") return;
    let live = true;
    fetchBooks().then((r) => { if (live) { setBooks(r.list); setLimit(r.limit); } }).catch((e) => live && setError(e instanceof Error ? e.message : "Your books could not be loaded."));
    return () => { live = false; };
  }, [session]);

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
      sub="Turn a sermon into a book"
      backHref="/studio"
      backLabel="Back to Studio"
      next="/account/website/books"
      right={<button type="button" onClick={() => { setMaking(true); setError(""); }} className={gradientButton}><Ico name="plus" /><span className="hidden sm:inline">New book</span></button>}
    >
      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {error && <p role="alert" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-2.5 text-sm font-semibold">{error}</p>}

          {making && (
            <form onSubmit={start} className="space-y-3 rounded-[14px] border border-line p-4">
              <h2 className="m-0 text-[15px] font-extrabold">Start a book</h2>
              <div role="group" aria-label="Where the sermon comes from" className="inline-flex rounded-[10px] border border-line-strong p-0.5 text-[13px] font-semibold">
                <button type="button" aria-pressed={from === "text"} onClick={() => setFrom("text")} className={cn("h-8 rounded-[8px] px-3", from === "text" ? "bg-ink text-card" : "text-muted")}>Paste the text</button>
                <button type="button" aria-pressed={from === "recording"} onClick={() => setFrom("recording")} className={cn("h-8 rounded-[8px] px-3", from === "recording" ? "bg-ink text-card" : "text-muted")}>From a recording</button>
              </div>
              {from === "recording" && (
                <div className="space-y-1">
                  <p className="m-0 text-[13px] text-muted">Choose a sermon recording. We turn what is said into text, and you check it and design the book. Recordings up to 2 hours long, in English.</p>
                  <RecordingPicker value={audio?.id ?? null} onPick={(a) => { setError(""); setAudio(a); setTitle((t) => t || a.title); }} />
                </div>
              )}
              <label className="block text-[12px] text-muted">Title
                <input className={cn(fieldClass, "mt-0.5 text-ink")} value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="Walking in Grace" autoFocus={from === "text"} />
              </label>
              <label className="block text-[12px] text-muted">Author
                <input className={cn(fieldClass, "mt-0.5 text-ink")} value={author} maxLength={100} onChange={(e) => setAuthor(e.target.value)} placeholder="Pastor A. Bello" />
              </label>
              <div className="flex gap-2">
                <button type="submit" disabled={busy} className={gradientButton}>{busy ? "Starting…" : from === "recording" ? "Turn into a book" : "Start book"}</button>
                <button type="button" onClick={() => setMaking(false)} className={smallButton}>Cancel</button>
              </div>
            </form>
          )}

          {books === null && !error && <BuilderLoading />}

          {books && books.length === 0 && !making && (
            <div className="rounded-[14px] border border-dashed border-line-strong p-8 text-center">
              <h2 className="m-0 text-[17px] font-extrabold">Start your first book</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">Paste a sermon or start from a recording, choose a page design, make a cover with your photo, and see the finished pages.</p>
              <button type="button" onClick={() => setMaking(true)} className={cn(gradientButton, "mt-4")}>New book</button>
            </div>
          )}

          {books && books.length > 0 && (
            <>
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
