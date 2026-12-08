import { photoSlotsFor, type MySite } from "./site-builder";

/** What is still unfinished on a website: starter words left in [brackets], and empty photo spots. Only what visitors would see is counted. */
export type JumpTarget = { pageId: number; sectionId: number };
export type SiteProgress = { placeholders: number; emptyPhotos: number; published: boolean; firstPlaceholder: JumpTarget | null; firstEmptyPhoto: JumpTarget | null };

const BRACKETED = /\[[^\]]+\]/;

/** How many pieces of text still hold a [bracketed] starter word, however deep they sit in a section. */
function countBracketed(value: unknown): number {
  if (typeof value === "string") return BRACKETED.test(value) ? 1 : 0;
  if (Array.isArray(value)) return value.reduce<number>((n, v) => n + countBracketed(v), 0);
  if (value && typeof value === "object") return Object.values(value).reduce<number>((n, v) => n + countBracketed(v), 0);
  return 0;
}

const isFilled = (value: unknown) => (Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim() !== "");

export function siteProgress(site: MySite): SiteProgress {
  let placeholders = 0;
  let emptyPhotos = 0;
  let firstPlaceholder: JumpTarget | null = null;
  let firstEmptyPhoto: JumpTarget | null = null;

  for (const page of site.pages) {
    if (!page.isVisible) continue;
    for (const section of page.sections) {
      if (!section.isVisible) continue;
      const found = countBracketed(section.content);
      placeholders += found;
      if (found > 0 && !firstPlaceholder) firstPlaceholder = { pageId: page.id, sectionId: section.id };
      for (const slot of photoSlotsFor(section.type, section.variant)) {
        if (isFilled(section.content[slot.key])) continue;
        emptyPhotos += 1;
        if (!firstEmptyPhoto) firstEmptyPhoto = { pageId: page.id, sectionId: section.id };
      }
    }
  }

  // The business details count too: an address or phone left as a starter word would be shown to visitors.
  placeholders += countBracketed([site.title, site.tagline, site.contact]);

  return { placeholders, emptyPhotos, published: !!site.publishedAt, firstPlaceholder, firstEmptyPhoto };
}
