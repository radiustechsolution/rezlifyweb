/**
 * The little formatting organisers can use in a description: **bold**, "## " headings, "- " and "1. " lists.
 * It is read into plain pieces here and never into HTML, so nothing typed can run on the page.
 */
export type Block =
  | { type: "heading"; text: string }
  | { type: "text"; lines: string[] }
  | { type: "list"; ordered: boolean; items: string[] };

const BULLET = /^\s*[-•*]\s+(.*)$/;
const NUMBER = /^\s*\d{1,3}[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,3}\s+(.*)$/;

export function blocks(source: string): Block[] {
  const out: Block[] = [];
  let open: Block | null = null;

  for (const line of source.replace(/\r\n?/g, "\n").split("\n")) {
    const bullet = line.match(BULLET);
    const number = bullet ? null : line.match(NUMBER);
    const item = bullet ?? number;
    const heading = line.match(HEADING);

    if (item) {
      const ordered = Boolean(number);
      if (open?.type !== "list" || open.ordered !== ordered) out.push((open = { type: "list", ordered, items: [] }));
      open.items.push(item[1]);
    } else if (heading) {
      out.push({ type: "heading", text: heading[1] });
      open = null;
    } else if (!line.trim()) {
      // A blank line ends a paragraph. Blank lines between list items don't split the list.
      if (open?.type !== "list") open = null;
    } else {
      if (open?.type !== "text") out.push((open = { type: "text", lines: [] }));
      open.lines.push(line);
    }
  }

  return out;
}

/** Splits a line at **bold**: odd-numbered pieces are bold. A lone ** stays as typed. */
export const pieces = (line: string) => line.split(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g);

/** The words alone, for link previews and search results. */
export const plain = (source: string) =>
  blocks(source)
    .map((b) => (b.type === "heading" ? b.text : b.type === "list" ? b.items.join(", ") : b.lines.join(" ")))
    .join(" ")
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, "$1");

const SHORT = 120;

/**
 * "Format for me": turns ordinary pasted text into headings and lists. A short line ending in ":" becomes a
 * heading, the short lines under it become a list, and WhatsApp's *bold* becomes bold. No words are changed.
 */
export function tidy(source: string): string {
  const lines = source
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trim().replace(/(^|[\s(])\*(?![\s*])([^*\n]+?)(?<![\s*])\*(?=$|[\s.,!?;:)])/g, "$1**$2**"))
    // Other people's bullets (ticks, arrows, dots) become ordinary ones.
    .map((l) => l.replace(/^(?:[•●▪◦‣➤➢►✓✔✅☑👉🔹🔸]\uFE0F?|[-–—])\s*/u, "- "));

  const out: string[] = [];
  const blank = () => {
    if (out.length && out[out.length - 1] !== "") out.push("");
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) {
      blank();
      continue;
    }
    const bare = line.replace(/^\*\*(.+)\*\*$/, "$1");
    if (!(bare.endsWith(":") && bare.length <= 90 && !BULLET.test(line) && !HEADING.test(line))) {
      out.push(line);
      continue;
    }

    // What follows the heading: short lines, until a long one, another heading or the end.
    const items: string[] = [];
    let end = i;
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j];
      if (!next) continue;
      const item = next.match(BULLET)?.[1] ?? next.match(NUMBER)?.[1] ?? next;
      if (item.length > SHORT || HEADING.test(next) || item.endsWith(":") || item.endsWith("?")) break;
      items.push(NUMBER.test(next) ? next : `- ${item}`);
      end = j;
    }

    blank();
    out.push(`## ${bare.slice(0, -1).trim()}`);
    if (items.length >= 2) {
      out.push(...items);
      blank();
      i = end;
    }
  }

  return out.join("\n").trim();
}

export const EXAMPLE = `Say in a line or two what this is about, and why someone should care.

## What you will get
- The first thing
- The second thing
- The third thing

## Who it's for
Say who should join or fill this. **Put the most important words in bold.**`;
