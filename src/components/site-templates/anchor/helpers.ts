import type { PublishedPage, PublishedProduct, PublishedSection, PublishedSite } from "@/lib/server/sites";

/** Reading an owner's section content safely: anything missing or the wrong kind becomes a default. */
export const text = (content: Record<string, unknown>, key: string, fallback = ""): string => {
  const value = content[key];
  return typeof value === "string" ? value : fallback;
};

export const items = <T extends Record<string, unknown>>(content: Record<string, unknown>, key = "items"): T[] => {
  const value = content[key];
  return Array.isArray(value) ? (value.filter((v) => v && typeof v === "object") as T[]) : [];
};

/** A moving part is on unless the owner switched it off. */
export const isOn = (section: PublishedSection | undefined, key: string): boolean => section?.settings?.[key] !== false;

/** An address to a page of this website: the home page is "/". */
export const pageHref = (site: PublishedSite, key: string, fallback = "/"): string => {
  const page = site.pages.find((p) => p.key === key);
  if (page) return slugHref(site, page.slug);
  if (!fallback.startsWith("#")) return fallback;
  // No page of its own: a "#book" button goes to whichever page has that part, and failing that to where
  // people can get in touch. A bare "#book" would do nothing when the part is on another page.
  const place = fallback.slice(1);
  for (const type of [...(PLACES[place] ?? []), "contact"]) {
    const holder = site.pages.find((p) => p.sections.some((s) => s.type === type));
    if (holder) return `${slugHref(site, holder.slug)}#${type === "contact" ? "contact" : place}`;
  }
  return fallback;
};

/** The kinds of section that answer to each built-in "#place" a button can point at, best first. */
const PLACES: Record<string, string[]> = {
  about: ["about"],
  book: ["booking"],
  books: ["books"],
  events: ["events"],
  give: ["give"],
  lookbook: ["gallery"],
  menu: ["menu"],
  quote: ["booking"],
  services: ["services"],
  team: ["team"],
  visit: ["map", "hours", "contact"],
  watch: ["sermons", "video"],
  work: ["gallery", "projects"],
};

/** Where "Shop now" goes: the page whose products list is longest (the home page for new stores), at its list. */
export const shopLink = (site: PublishedSite): string => {
  let best: { slug: string; count: number } | null = null;
  for (const page of site.pages) {
    for (const s of page.sections) {
      if (s.type !== "products") continue;
      const count = Number(s.content.count) || 8;
      if (!best || count > best.count) best = { slug: page.slug, count };
    }
  }
  return `${slugHref(site, best?.slug ?? "")}#shop`;
};

/**
 * Where "Chat on Rezlify" goes: the page on rezlify.com that starts a chat with the website's owner.
 * (A website lives on its own address, so on the live site this is a full address; in a preview it goes nowhere.)
 */
export const chatHref = (site: PublishedSite): string =>
  site.basePath ? "#" : `${process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "https://rezlify.com" : ""}/messages/new?site=${site.name}`;

/** The address of a page by its slug, inside the preview when there is one. */
export const slugHref = (site: PublishedSite, slug: string): string => `${site.basePath ?? ""}/${slug}`;

/** Colours: the design's own for light or dark, with the owner's choices over them. */
const THEMES = {
  dark: { bg: "#0F150E", tx: "#F1EFE4", mu: "#A8B3A0", card: "#182116", card2: "#25331F", line: "rgba(255,255,255,.14)", phBg: "#1E2A1B", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#D6B36A", btn: "#D6B36A", btnt: "#0F150E" },
  light: { bg: "#F2F0E6", tx: "#1B2418", mu: "#5A6554", card: "#FFFFFF", card2: "#E3E5D6", line: "rgba(27,36,24,.15)", phBg: "#DDE0CF", phDot: "rgba(27,36,24,.12)", shadow: "0 24px 60px rgba(27,36,24,.14)", act: "#3F5B34", btn: "#2F4A27", btnt: "#FFFFFF" },
} as const;

export function themeVars(site: PublishedSite): Record<string, string> {
  const t = THEMES[site.mode] ?? THEMES.dark;
  const c = site.colors ?? {};
  const pick = (key: string, fallback: string) => (/^#[0-9A-Fa-f]{6}$/.test(c[key] ?? "") ? c[key] : fallback);
  return {
    "--an-bg": pick("background", t.bg),
    "--an-tx": pick("text", t.tx),
    "--an-mu": t.mu,
    "--an-card": t.card,
    "--an-card2": t.card2,
    "--an-line": t.line,
    "--an-ph-bg": t.phBg,
    "--an-ph-dot": t.phDot,
    "--an-shadow": t.shadow,
    "--an-act": pick("accent", t.act),
    "--an-btn": pick("button", pick("accent", t.btn)),
    "--an-btnt": pick("button_text", t.btnt),
  };
}

/** Sections of a page that are of one type, in order. */
export const ofType = (page: PublishedPage, type: string) => page.sections.filter((s) => s.type === type);

/** A web address that is safe to put in a link or picture. */
export const safeUrl = (value: unknown): string | null => (typeof value === "string" && /^https?:\/\//i.test(value) ? value : null);

/** Kobo as naira: 450000 → "₦4,500". */
export const money = (kobo: number): string => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;

/** "per kg", or nothing for things sold by the piece. */
export const perUnit = (unit: string): string => (unit === "piece" || !unit ? "" : ` / ${unit}`);

/** The 11-character id in any normal YouTube link (watch, youtu.be, shorts, embed, live). Null for anything else. */
export function youtubeId(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const m = url.trim().match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** The picture YouTube makes for a video. Null for anything that is not a YouTube link. "mq" and "max" are true widescreen; "hq" has black bars above and below. */
export function youtubeThumb(url: unknown, size: "mq" | "max" | "hq" = "mq"): string | null {
  const id = youtubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/${size === "max" ? "maxresdefault" : size === "hq" ? "hqdefault" : "mqdefault"}.jpg` : null;
}

/** The ready-made places a button can go besides a page or a web address. Null for anything else. */
export function specialLink(site: PublishedSite, value: string): string | null {
  if (!value.startsWith("rezlify:")) return null;
  const { phone, whatsapp, email } = site.contact ?? {};
  const digits = (whatsapp || phone || "").replace(/\D/g, "");
  switch (value) {
    case "rezlify:shop":
      return shopLink(site);
    case "rezlify:chat":
      return chatHref(site);
    case "rezlify:whatsapp":
      return digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : chatHref(site);
    case "rezlify:call":
      return phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : chatHref(site);
    case "rezlify:email":
      return email ? `mailto:${email}` : chatHref(site);
    default:
      return null;
  }
}

/** Where a banner's button goes: the owner's own link (inside this site, or a full address), else the shop. */
export function linkFor(site: PublishedSite, link: unknown): string {
  if (typeof link === "string" && link.trim()) {
    const value = link.trim();
    const special = specialLink(site, value);
    if (special) return special;
    if (value.startsWith("/") && !value.startsWith("//")) return `${site.basePath ?? ""}${value}`;
    if (value.startsWith("#")) return value;
    const full = safeUrl(value);
    if (full) return full;
  }
  return shopLink(site);
}

/** "+₦1,500", "−₦300", or nothing when a choice does not change the price. Kobo. */
export function deltaText(delta: number): string {
  if (!delta) return "";
  return `${delta > 0 ? "+" : "−"}${money(Math.abs(delta))}`;
}

/** What was picked on a basket or order line, as one short line: "Beef, Plantain, Egg". */
export function choiceText(choices?: { name: string }[] | null): string {
  return (choices ?? []).map((c) => c.name).join(", ");
}

/** "2026-12-13" as "Sun 13 Dec". */
export function dayText(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" });
}

/**
 * Which products a products section shows. By default every product; the owner can limit it to some categories,
 * or to products picked one by one. `all` says whether this is the full list, which is the one that can show more
 * and follows the visitor's search. A shop with thousands of products only has a first slice in `site.products`, and
 * the chosen products of limited sections are loaded by the server (`site.sectionProducts`).
 */
export function productsFor(site: PublishedSite, content: Record<string, unknown>, sectionId?: number | string): { list: PublishedProduct[]; all: boolean } {
  const every = site.products ?? [];
  const f = content.filter as { by?: unknown; categories?: unknown; picked?: unknown } | undefined;
  if (!f || typeof f !== "object" || (f.by !== "categories" && f.by !== "picked")) return { list: every, all: true };

  const loaded = sectionId !== undefined ? site.sectionProducts?.[String(sectionId)] : undefined;
  if (loaded) return { list: loaded, all: false };

  if (f.by === "categories") {
    const names = (Array.isArray(f.categories) ? f.categories : []).filter((n): n is string => typeof n === "string");
    return { list: every.filter((p) => !!p.category && names.includes(p.category)), all: false };
  }
  const ids = (Array.isArray(f.picked) ? f.picked : []).filter((n): n is number => typeof n === "number");
  return { list: ids.map((id) => every.find((p) => p.id === id)).filter((p): p is PublishedProduct => !!p), all: false };
}

/** The categories products are in, with how many: from the whole shop when only a first slice is loaded. */
export function categoriesOf(site: PublishedSite): { name: string; count: number }[] {
  if (site.productCategories) return site.productCategories;
  const counts = new Map<string, number>();
  for (const p of site.products ?? []) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count }));
}

/** "Block heels" → "block-heels": a category's place in the address. */
export const categorySlug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/** The product category a name or address part stands for, as the owner wrote it; null when no product has it. */
export function findCategory(site: { products?: { category?: string | null }[]; productCategories?: { name: string }[] }, name: string): string | null {
  const want = categorySlug(name);
  if (!want) return null;
  if (site.productCategories) return site.productCategories.find((c) => categorySlug(c.name) === want)?.name ?? null;
  for (const p of site.products ?? []) if (p.category && categorySlug(p.category) === want) return p.category;
  return null;
}

/** The page that lists every product in a category. A name no product has goes to the shop instead. */
export function categoryHref(site: PublishedSite, name: string): string {
  const real = findCategory(site, name);
  if (real) return `${site.basePath ?? ""}/category/${categorySlug(real)}`;
  return `${shopLink(site).replace(/#shop$/, "")}?cat=${encodeURIComponent(name)}#shop`;
}

/** The settings of the button in the page header. They are kept in the hero of the home page. */
export function headerContent(site: PublishedSite): Record<string, unknown> {
  const home = site.pages.find((p) => p.key === "home") ?? site.pages[0];
  const hero = home?.sections.find((s) => s.type === "hero");
  return (hero?.content ?? {}) as Record<string, unknown>;
}
