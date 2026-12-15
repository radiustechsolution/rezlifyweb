"use client";

import { call, json } from "./site-builder";
import type { BookChapter, BookSettings, DesignKey } from "./book-pages";
import { normalizeCover, type CoverSpec, type Placed } from "./book-cover";

export type BackLayoutKey = "auto" | "classic" | "centred" | "quote" | "photo" | "band" | "split";

export type BookBack = { blurb: string; bio: string; church: string; link: string; layout?: BackLayoutKey; quote?: string; quoteBy?: string; isbn?: string; price?: string; bg?: string | null; ink?: string | null; accent?: string | null; light?: string | null; size?: number | null; aboutLabel?: string | null };

/** One sermon book, as the API sends it. */
/** The share link of a published book, as its owner sees it. */
export type BookShare = { enabled: boolean; token: string | null; hasPin: boolean; allowPdf: boolean; freeChapters?: number | null };

/** A book started from a recording: how far turning it into text has got. */
export type BookTranscript = { status: "working" | "ready" | "failed"; progress: number; error: string | null };

/** The AI tidy of a book's text: how far it has got. */
export type BookTidy = { status: "working" | "ready" | "failed"; progress: number; error: string | null; /** What the AI is doing: tidying the text, planning the chapters, or writing them. */ mode?: "tidy" | "planning" | "writing"; /** How many chapters are being written (writing only). */ chapters?: number };

/** The tidied version, waiting for the author to accept it. Doubtful words are wrapped in ⟦ ⟧. */
export type TidyDraft = {
  chapters: { id: string; title: string; body: string }[];
  title: string;
  blurb: string;
  samples: { before: string; after: string }[];
  wordsBefore: number;
  wordsAfter: number;
  doubts: number;
  fallbacks: number;
  strength: "light" | "full";
  /** How many Bible passages were put in (only when asked for). */
  scriptures?: number;
  /** How many lines were marked as worth quoting (only when asked for). */
  quotes?: number;
};

export type SermonBook = {
  id: number;
  title: string;
  subtitle: string | null;
  author: string | null;
  design: DesignKey;
  settings: BookSettings;
  chapters: BookChapter[];
  /** The cover design; its pictures are web addresses once saved. Null until a cover is made. */
  cover: Record<string, unknown> | null;
  back: BookBack;
  audioId: number | null;
  words: number;
  /** The finished cover pictures for the PDF have been made and saved. */
  hasPrint: boolean;
  paid: boolean;
  /** What publishing costs, in naira. */
  price: number;
  /** Null until the book is published. */
  share: BookShare | null;
  /** How many different people have opened the shared book. */
  reads?: number;
  /** The book was started from an idea and written by the AI. */
  madeWithAi?: boolean;
  fromIdea?: boolean;
  /** Null for a book that was not started from a recording. */
  transcript: BookTranscript | null;
  /** Null when no tidy is running or waiting. */
  tidy: BookTidy | null;
  updatedAt: string;
};

export type BookPatch = Partial<Pick<SermonBook, "title" | "subtitle" | "author" | "design" | "chapters" | "back">> & { settings?: Partial<BookSettings>; cover?: Record<string, unknown> | null };

export const fetchBooks = () => call<{ data: SermonBook[]; meta: { limit: number } }>("/api/me/books").then((r) => ({ list: r.data, limit: r.meta.limit }));
export const fetchBook = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}`).then((r) => r.data);
export const createBook = (input: { title: string; author?: string; audioId?: number | null }) =>
  call<{ data: SermonBook }>("/api/me/books", json("POST", { title: input.title, author: input.author || null, audio_id: input.audioId ?? null })).then((r) => r.data);
export const saveBook = (id: number, patch: BookPatch) => call<{ data: SermonBook }>(`/api/me/books/${id}`, json("PATCH", patch)).then((r) => r.data);
export const deleteBook = (id: number) => call<unknown>(`/api/me/books/${id}`, json("DELETE"));

type Slot = "photo" | "photoalt" | "bg" | "coverprint" | "backprint";
const putImage = (id: number, slot: Slot, data: string) => call<{ data: { url: string } }>(`/api/me/books/${id}/images/${slot}`, json("PUT", { data })).then((r) => r.data.url);

const isData = (s: string | undefined): s is string => typeof s === "string" && s.startsWith("data:");
const slotOf = (url: string | undefined): Slot | null => (url ? (/\/images\/(photoalt|photo|bg)\?/.exec(url)?.[1] as Slot | undefined) ?? null : null);

/** Saves the pictures that are still inside the cover (as data), then the cover. Returns what was swapped so the screen can follow. */
export async function persistCover(bookId: number, spec: CoverSpec): Promise<{ saved: CoverSpec; swapped: Map<string, string> }> {
  const swapped = new Map<string, string>();
  const next: CoverSpec = JSON.parse(JSON.stringify(spec));

  async function keep(pic: { src: string }, candidates: Slot[], taken: (Slot | null)[]) {
    if (!isData(pic.src)) return;
    const slot = candidates.find((c) => !taken.includes(c));
    if (!slot) throw new Error("The pictures could not be saved.");
    const url = await putImage(bookId, slot, pic.src);
    swapped.set(pic.src, url);
    pic.src = url;
  }

  if (next.photo) {
    const p = next.photo as Placed;
    const other = slotOf(p.alt?.src);
    await keep(p, ["photo", "photoalt"], [other]);
    if (p.alt && isData(p.alt.src)) await keep(p.alt, ["photoalt", "photo"], [slotOf(p.src)]);
  }
  if (next.background) await keep(next.background, ["bg"], []);

  const clean = { ...next } as unknown as Record<string, unknown>;
  await saveBook(bookId, { cover: clean });
  return { saved: next, swapped };
}

/** Where a saved cover picture shows, as a cover the editor can draw (null for a book with no cover yet). */
export const coverOf = (book: Pick<SermonBook, "cover" | "title" | "author"> & { subtitle?: string | null }): CoverSpec => {
  const c = normalizeCover(book.cover ?? {});
  return book.cover ? c : { ...c, kicker: "", subtitle: book.subtitle ?? "", title: book.title, author: book.author ?? c.author };
};

export function savedAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Keeps the finished front and back cover pictures the PDF is made from. */
export async function savePrintPictures(bookId: number, front: string, back: string): Promise<void> {
  await putImage(bookId, "coverprint", front);
  await putImage(bookId, "backprint", back);
}

/** Starts the payment to publish a book. The person is sent to the returned address to pay on Paystack. */
export const startPublish = (id: number) => call<{ data: { url: string; reference: string } }>(`/api/me/books/${id}/publish`, json("POST")).then((r) => r.data);

/** Back from paying: asks the server to confirm it with Paystack. */
export const checkBookPayment = (reference: string) =>
  call<{ data: { status: string; paid: boolean; book: SermonBook | null } }>(`/api/me/books/payments/${reference}/check`, json("POST")).then((r) => r.data);

/** Fetches the PDF and hands it to the browser as a download. Throws the server's own words when it is refused. */
export async function downloadBookPdf(id: number, name: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`/api/me/books/${id}/pdf`, { cache: "no-store" });
  } catch {
    throw new Error("No internet connection. Please try again.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message ?? "The PDF can't be downloaded.");
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name.replace(/[^\p{L}\p{N} ._-]+/gu, "").trim() || "book"}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Changes how a published book is shared. pin: 4 digits to set one, "" to remove it. */
export const saveShare = (id: number, change: { enabled?: boolean; allowPdf?: boolean; pin?: string; newLink?: boolean; freeChapters?: number | null }) =>
  call<{ data: SermonBook }>(`/api/me/books/${id}/share`, json("PUT", { enabled: change.enabled, allow_pdf: change.allowPdf, pin: change.pin, new_link: change.newLink, free_chapters: change.freeChapters })).then((r) => r.data);

/** Starts a book from a recording in the audio library. The text arrives in the background. */
export const startFromAudio = (input: { audioId: number; title?: string; author?: string }) =>
  call<{ data: SermonBook }>("/api/me/books/from-audio", json("POST", { audio_id: input.audioId, title: input.title || undefined, author: input.author || undefined })).then((r) => r.data);

/** Tries again after a recording could not be turned into text. */
export const retryTranscript = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}/transcript/retry`, json("POST")).then((r) => r.data);

/** Starts the AI tidy. light: fillers and repeats only; full: also the calls to the audience. */
export const startTidy = (id: number, strength: "light" | "full", opts: { scripture?: boolean; quotes?: boolean } = {}) => call<{ data: SermonBook }>(`/api/me/books/${id}/tidy`, json("POST", { strength, scripture: opts.scripture ?? false, quotes: opts.quotes ?? false })).then((r) => r.data);

/** The tidied version waiting to be reviewed. */
export const fetchTidy = (id: number) => call<{ data: TidyDraft }>(`/api/me/books/${id}/tidy`).then((r) => r.data);

/** Uses the tidied version: its chapters replace the book's text. */
export const acceptTidy = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}/tidy/accept`, json("POST")).then((r) => r.data);

/** Keeps the author's own text (also clears a failed tidy). */
export const discardTidy = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}/tidy/discard`, json("POST")).then((r) => r.data);
