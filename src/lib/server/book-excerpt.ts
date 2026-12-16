const LIMIT = 1500;

/** Plain paragraphs from a chapter's text, with heading marks and bold marks taken out. */
const clean = (s: string) => s.replace(/^#{1,6}\s*/gm, "").replace(/(\*\*|__)/g, "").replace(/\r/g, "").trim();

/** The first part of a chapter, cut at the end of a sentence, as paragraphs. */
export function excerpt(body: string): { paragraphs: string[]; more: boolean } {
  const paragraphs: string[] = [];
  let used = 0;
  for (const raw of clean(body).split(/\n{2,}/)) {
    const p = raw.replace(/\s*\n\s*/g, " ").trim();
    if (!p) continue;
    if (used + p.length <= LIMIT) {
      paragraphs.push(p);
      used += p.length;
      continue;
    }
    const room = LIMIT - used;
    if (room > 200) {
      const cut = p.slice(0, room);
      const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
      paragraphs.push(end > 80 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`);
    }
    return { paragraphs, more: true };
  }
  return { paragraphs, more: false };
}
