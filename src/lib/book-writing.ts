import { call, json } from "./site-builder";
import type { SermonBook, TidyDraft } from "./sermon-books";

/** One chapter of the plan: what it is called, the points it makes, and which parts of the talk it draws on. */
export type PlanChapter = { title: string; points: string[]; sources: number[] };

/** The chapter plan for "Write it as a book", waiting for the author to look at it. */
export type WritePlan = { title: string; subtitle: string; blurb: string; words: number; parts: number; chapters: PlanChapter[] };

export type WriteChoices = { scripture: boolean; length: "shorter" | "fuller"; chapters: PlanChapter[] };

/** Starts reading the text and making a chapter plan. */
export const startWritePlan = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}/write/plan`, json("POST")).then((r) => r.data);

/** Writes the chapters of the plan the author approved. */
export const startWriteBook = (id: number, choices: WriteChoices) =>
  call<{ data: SermonBook }>(`/api/me/books/${id}/write/start`, json("POST", choices)).then((r) => r.data);

type Waiting = { stage?: string; title?: string; subtitle?: string; blurb?: string; words?: number; parts?: string[]; outline?: PlanChapter[] };

/** What is waiting once the AI has finished: a chapter plan to look at, or a tidied or written text to accept. */
export async function fetchWaiting(id: number): Promise<{ plan: WritePlan } | { draft: TidyDraft }> {
  const d = await call<{ data: TidyDraft & Waiting }>(`/api/me/books/${id}/tidy`).then((r) => r.data);
  if (d.stage === "outline" && Array.isArray(d.outline)) {
    return { plan: { title: d.title ?? "", subtitle: d.subtitle ?? "", blurb: d.blurb ?? "", words: d.words ?? 0, parts: Array.isArray(d.parts) ? d.parts.length : 0, chapters: d.outline } };
  }
  return { draft: d };
}

/** Carries on writing a book that stopped part-way, keeping the chapters already written. */
export const retryWriteBook = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}/write/retry`, json("POST")).then((r) => r.data);
