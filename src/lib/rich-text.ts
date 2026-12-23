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
