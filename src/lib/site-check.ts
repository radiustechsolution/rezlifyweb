import type { MySite } from "./site-builder";

/**
 * The last check before a website goes live: what would a visitor see that isn't finished?
 * It reads the preview of every page, as the designs draw it, and looks for starter words in [brackets],
 * photo boxes with no photo, and buttons or links that lead nowhere.
 */

export type Finding =
  | { kind: "sample"; text: string }
  | { kind: "photo" }
  | { kind: "made-up"; count: number; type: string }
  | { kind: "link"; label: string; why: string }
  | { kind: "shop" };

/** Where on the website something was found. A section can be opened and hidden; the top and bottom bars have their own settings. */
export type Place = { area: "section"; pageId: number; sectionId: number; type: string } | { area: "menu" } | { area: "footer" };

export type Issue = {
  key: string;
  place: Place;
  /** Every section with the very same problems (the same part shown on several pages). */
  sectionIds: number[];
  pageTitles: string[];
  findings: Finding[];
};

/** The preview's address for a page of the website. */
const PREVIEW = "/site-preview";

const BRACKETED = /\[[^\][]*[\p{L}\p{N}][^\][]*\]/u;

/** Parts of the address that lead to a page made for each product, book or gallery, not one of the website's own pages. */
const MADE_PAGES = /^(shop|book|category|gallery|messages)(\/|$)/;

function linkProblem(a: Element, doc: Document, slugs: Set<string>): string | null {
  const href = (a.getAttribute("href") ?? "").trim();
  if (href === "") return "has no link";
  // The preview stands "#" in for the chat and other things that only work once the website is live.
  if (href === "#") return null;
  if (href.startsWith("#")) {
    const id = href.slice(1);
    return doc.getElementById(id) || doc.getElementsByName(id).length ? null : "goes to a part that isn't on this page";
  }
  if (/^tel:/i.test(href)) return href.replace(/\D/g, "").length >= 7 ? null : "has no phone number";
  if (/^mailto:/i.test(href)) return /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+/i.test(href) ? null : "has no email address";
  if (/^https?:\/\//i.test(href)) {
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      return "is not a full web address";
    }
    if (!url.hostname.includes(".")) return "is not a full web address";
    if (/(^|\.)example\.(com|org|net)$/i.test(url.hostname)) return "still goes to a sample address";
    if (url.hostname === "wa.me" && url.pathname.replace(/\D/g, "").length < 10) return "has no WhatsApp number";
    return null;
  }
  if (href.startsWith("/")) {
    const [path] = href.split(/[?#]/);
    // A file, like a price list.
    if (/\.[a-z0-9]+$/i.test(path)) return null;
    const clean = (path === PREVIEW || path.startsWith(`${PREVIEW}/`) ? path.slice(PREVIEW.length) : path).replace(/^\/+|\/+$/g, "");
    if (slugs.has(clean) || MADE_PAGES.test(clean)) return null;
    return "goes to a page that is hidden or deleted";
  }
  return null;
}

/** An empty box standing where a photo should be. Soft backgrounds behind words are meant to work without one. */
function emptyPhotoBoxes(doc: Element): Element[] {
  // A box filling a whole part with no word in it is a soft background behind the words, not a missing photo.
  const boxes = [...doc.querySelectorAll('[aria-label^="Photo placeholder"]')].filter((box) => !box.classList.contains("inset-0") || [...box.children].some((c) => c.tagName === "SPAN" && c.textContent?.trim() === "Photo"));
  const tiles = [...doc.querySelectorAll(".or-pic")].filter((tile) => !tile.querySelector("img, video"));
  return [...boxes, ...tiles, ...doc.querySelectorAll(".sh-photo-empty")];
}

type Where = { place: Place; pageTitle: string };

type Seen = { el: Element; finding: Finding };

/** Everything unfinished inside one block of the page. */
function scanBlock(block: Element, doc: Document, slugs: Set<string>): Seen[] {
  const seen: Seen[] = [];
  // Hints the preview shows about an empty part. Visitors never see those.
  const skip = (el: Element) => !!el.closest("script, style, template, noscript, .anx-hint");

  const walker = doc.createTreeWalker(block, 4 /* text */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    // A logo strip with nothing in it says "Your logo".
    const found = node.textContent?.trim() === "Your logo" ? ["Your logo"] : node.textContent?.match(BRACKETED);
    if (el && found && !skip(el)) seen.push({ el, finding: { kind: "sample", text: found[0].length > 60 ? `${found[0].slice(0, 57)}…]` : found[0] } });
  }

  for (const el of emptyPhotoBoxes(block)) if (!skip(el)) seen.push({ el, finding: { kind: "photo" } });

  for (const a of block.querySelectorAll("a")) {
    // A link with no address at all is often only a place to jump to.
    if (!a.hasAttribute("href") || skip(a)) continue;
    const why = linkProblem(a, doc, slugs);
    if (!why) continue;
    const label = (a.textContent?.replace(/[→\s]+/g, " ").trim() || a.getAttribute("aria-label") || "A link").slice(0, 40);
    seen.push({ el: a, finding: { kind: "link", label, why } });
  }

  return seen;
}

function scanPage(doc: Document, page: MySite["pages"][number], slugs: Set<string>, add: (where: Where, finding: Finding) => void) {
  // The bars at the top and bottom, drawn with no parts between them.
  const chrome = doc.querySelector("[data-rz-chrome]")!;
  const bars = scanBlock(chrome, doc, slugs);
  for (const { el, finding } of bars) add({ place: { area: el.closest("footer") ? "footer" : "menu" }, pageTitle: page.title }, finding);

  for (const section of page.sections) {
    const block = doc.querySelector(`[data-rz-part="${section.id}"]`);
    if (!block) continue;
    // Each part is drawn with the bars around it, so what the bars alone showed is taken out again.
    const repeats = new Map<string, number>();
    for (const { finding } of bars) repeats.set(findingKey(finding), (repeats.get(findingKey(finding)) ?? 0) + 1);
    for (const { finding } of scanBlock(block, doc, slugs)) {
      const key = findingKey(finding);
      const left = repeats.get(key) ?? 0;
      if (left > 0) repeats.set(key, left - 1);
      else add({ place: { area: "section", pageId: page.id, sectionId: section.id, type: section.type }, pageTitle: page.title }, finding);
    }
  }
}

const findingKey = (f: Finding) => (f.kind === "sample" ? `s:${f.text}` : f.kind === "link" ? `l:${f.label}:${f.why}` : f.kind === "made-up" ? `m:${f.type}:${f.count}` : f.kind);

/** Puts what was found into one entry per section, and one entry for the same section repeated on several pages. */
export function gather(found: { where: Where; finding: Finding }[]): Issue[] {
  const places = new Map<string, { place: Place; pageTitle: string; findings: Finding[] }>();
  for (const { where, finding } of found) {
    const p = where.place;
    const id = p.area === "section" ? `s${p.sectionId}` : p.area;
    const entry = places.get(id) ?? { place: p, pageTitle: where.pageTitle, findings: [] };
    entry.findings.push(finding);
    places.set(id, entry);
  }

  const issues = new Map<string, Issue>();
  for (const [id, { place, pageTitle, findings }] of places) {
    // The top and bottom bars are on every page: one entry, without the repeats.
    const once = place.area === "menu" || place.area === "footer" ? [...new Map(findings.map((f) => [findingKey(f), f])).values()] : findings;
    const same = place.area === "section" ? `${place.type}|${once.map(findingKey).sort().join("|")}` : id;
    const issue = issues.get(same) ?? { key: same, place, sectionIds: [], pageTitles: [], findings: once };
    if (place.area === "section") issue.sectionIds.push(place.sectionId);
    if (!issue.pageTitles.includes(pageTitle)) issue.pageTitles.push(pageTitle);
    issues.set(same, issue);
  }

  return [...issues.values()];
}

/** Reads every visible page of the website the builder has open. Throws when the preview can't be read. */
export async function checkSite(site: MySite, signal?: AbortSignal): Promise<Issue[]> {
  const pages = site.pages.filter((p) => p.isVisible);
  const slugs = new Set(pages.map((p) => p.slug));
  const found: { where: Where; finding: Finding }[] = [];

  // A shop with nothing on sale yet: the shop parts stay hidden from visitors, so only that is worth saying.
  const shopSection = pages.flatMap((p) => p.sections.filter((s) => s.isVisible && (s.type === "products" || s.type === "sale")).map((s) => ({ p, s })))[0];
  const emptyShop = !!shopSection && site.productCount === 0;
  if (emptyShop) found.push({ where: { place: { area: "section", pageId: shopSection.p.id, sectionId: shopSection.s.id, type: shopSection.s.type }, pageTitle: shopSection.p.title }, finding: { kind: "shop" } });

  const htmls = await Promise.all(
    pages.map(async (page) => {
      const res = await fetch(`${PREVIEW}${page.slug ? `/${page.slug}` : ""}?check=1`, { credentials: "same-origin", cache: "no-store", signal });
      if (!res.ok) throw new Error("The preview could not be read.");
      return res.text();
    }),
  );

  // The made-up sermons, events, reviews and people a design starts with. The server knows which are untouched.
  for (const page of pages) {
    for (const s of page.sections) {
      if (s.isVisible && s.sampleRows) found.push({ where: { place: { area: "section", pageId: page.id, sectionId: s.id, type: s.type }, pageTitle: page.title }, finding: { kind: "made-up", count: s.sampleRows, type: s.type } });
    }
  }

  pages.forEach((page, i) => {
    const doc = new DOMParser().parseFromString(htmls[i], "text/html");
    // The preview answers "Please sign in" and the like with a normal page: that is not a checked website.
    if (!doc.querySelector("[data-rz-chrome]")) throw new Error("The preview could not be read.");
    scanPage(doc, page, slugs, (where, finding) => {
      const type = where.place.area === "section" ? where.place.type : "";
      if (emptyShop && (type === "products" || type === "sale")) return;
      found.push({ where, finding });
    });
  });

  return gather(found);
}
