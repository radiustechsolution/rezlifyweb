import { call, json } from "./site-builder";

export type ChapterAiMode = "write" | "improve" | "shorten" | "clearer" | "scripture";

export type ChapterAiInput = {
  mode: ChapterAiMode;
  title: string;
  notes?: string;
  body?: string;
  book_title: string;
  outline: string[];
  position: number;
  before: string;
  after: string;
  target: number;
};

/** The AI's version of one chapter. Nothing is saved: the author decides whether to use it. */
export const chapterAi = (input: ChapterAiInput) => call<{ data: { text: string } }>("/api/me/books/chapter-ai", json("POST", input)).then((r) => r.data.text);
