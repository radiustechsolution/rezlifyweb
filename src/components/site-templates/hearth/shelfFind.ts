import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { items, safeUrl, text } from "../anchor/helpers";
import type { Book } from "./Books";
import { slugsOf } from "./slugs";

export type ShelfHit = { book: Book; index: number; slug: string; list: Book[]; slugs: string[]; section: PublishedSection };

/** The book a website address like /book/walking-in-grace points at, with the list it sits in. Null when there is no such book. */
export function findShelfBook(site: PublishedSite, slug: string): ShelfHit | null {
  if (site.templateKey !== "shelf") return null;
  const sections = site.pages.flatMap((p) => p.sections).filter((s) => s.type === "books" && s.variant === "grid");
  for (const section of sections) {
    const list = items<Book>(section.content);
    const slugs = slugsOf(list.map((b) => b.title), "book");
    const index = slugs.indexOf(slug);
    if (index >= 0 && (list[index].title ?? "").trim() !== "") return { book: list[index], index, slug, list, slugs, section };
  }
  return null;
}

/** The book's token, from its buying or reading link. */
export function bookToken(...urls: (string | undefined)[]): string | null {
  for (const u of urls) {
    const m = (u ?? "").match(/\/(?:buy|read)\/([a-z0-9]{10})(?:[/?#]|$)/);
    if (m) return m[1];
  }
  return null;
}

/** The author, from the website's About section: a photo and a few words. Null when there is nothing to say. */
export function shelfAuthor(site: PublishedSite): { name: string; text: string; photo: string | null } | null {
  for (const page of site.pages) {
    const about = page.sections.find((s) => s.type === "about");
    if (!about) continue;
    const body = text(about.content, "text").trim();
    if (!body) continue;
    const short = body.length > 320 ? `${body.slice(0, body.lastIndexOf(" ", 320))}…` : body;
    return { name: text(about.content, "title").trim() || site.title, text: short, photo: safeUrl(about.content.photo) };
  }
  return null;
}
