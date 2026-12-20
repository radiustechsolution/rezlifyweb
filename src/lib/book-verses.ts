import { call, json } from "./site-builder";

export type VerseResult = { text: string; filled: number; checked: number; missing: string[] };

/** Fills {{Reference}} markers with the King James verse and puts the exact King James words into quotes already written out. */
export const fillVerses = (text: string) => call<{ data: VerseResult }>("/api/me/books/verses", json("POST", { text })).then((r) => r.data);

/** A short line saying what was done. */
export function versesNote(r: VerseResult): string {
  const done = r.filled + r.checked;
  const parts = [done === 0 ? "No Bible verses to fill in or check." : `${done} verse${done === 1 ? "" : "s"} set from the King James Bible.`];
  if (r.missing.length) parts.push(`Not found, left as they were: ${r.missing.join(", ")}.`);
  return parts.join(" ");
}
