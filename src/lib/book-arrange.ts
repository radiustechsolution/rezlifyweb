import { call, json } from "./site-builder";

export type ArrangedChapter = { title: string; body: string };

/** Asks the AI where the chapters of a finished text start. Only the cuts and titles are the AI's: the words are the author's own. */
export const arrangeText = (text: string) =>
  call<{ data: { chapters: ArrangedChapter[] } }>("/api/me/books/arrange", json("POST", { text })).then((r) => r.data.chapters);
