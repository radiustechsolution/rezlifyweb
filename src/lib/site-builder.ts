"use client";

import { BORROWED } from "./borrowed-looks";
import { camelKeys } from "./camel";
import type { LogoSpec } from "./logo";
import type { SiteFooter, SiteNav } from "./server/sites";
import { getCurrentSite, setCurrentSite, siteHeaders } from "./site-current";
import { offerTopUp } from "@/lib/ai-top-up";

/**
 * The website builder: what the API sends and what we send back.
 * Money anywhere in the builder API is in kobo; the editor forms use naira.
 */

export type SiteSocial = { platform: string; url: string };

export type SiteSection = {
  id: number;
  type: string;
  variant: string;
  position: number;
  isVisible: boolean;
  content: Record<string, unknown>;
  settings: Record<string, boolean | number | string>;
  /** Copies of one part on different pages share a key: fill it in once and every copy shows it. */
  linkKey?: string | null;
  /** Rows still exactly as the design made them up (sermons, reviews, people…). */
  sampleRows?: number;
  /** The other pages that show this same part. */
  sharedWith?: string[];
};

export type SitePage = {
  id: number;
  key: string;
  slug: string;
  title: string;
  position: number;
  isVisible: boolean;
  showInMenu: boolean;
  menuParent?: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sections: SiteSection[];
};

export type MySite = {
  id: string;
  /** How many changes can be undone and redone. Kept by the server, so it survives a reload. */
  history?: { undo: number; redo: number };
  templateKey: string;
  mode: "light" | "dark";
  grain?: "off" | "subtle" | "film" | null;
  colors: Record<string, string>;
  title: string;
  tagline: string | null;
  logoPath: string | null;
  /** How a logo made in the builder was made (icon, colours, fonts), so Edit can open it again. Null for an uploaded picture. */
  logoSpec: Record<string, unknown> | null;
  /** The small square icon for the browser tab. Empty means the logo is used. */
  faviconPath: string | null;
  contact: { phone?: string; whatsapp?: string; email?: string; address?: string; hours?: string };
  footer: SiteFooter | null;
  nav: SiteNav | null;
  name: string | null;
  /** Addresses the website used to have, which still forward to it. */
  oldNames?: string[];
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  /** The design the website had before the last change; null when there is nothing to go back to. */
  previousTemplateKey: string | null;
  newEnquiries: number;
  /** How many products the shop has, so the editor can say when a hidden shop page is ready to show. */
  productCount: number;
  social: SiteSocial[];
  pages: SitePage[];
};

export class SiteError extends Error {
  constructor(
    message: string,
    public status = 0,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    // Calls about "the website" say which one; the list of websites does not need to.
    const about = url.startsWith("/api/me/site") && !url.startsWith("/api/me/sites") ? siteHeaders() : {};
    res = await fetch(url, { ...init, headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...about, ...init?.headers }, cache: "no-store" });
  } catch {
    throw new SiteError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    offerTopUp(body);
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new SiteError(Object.values(errors)[0]?.[0] ?? body?.message ?? "Something went wrong. Please try again.", res.status, errors);
  }
  return camelKeys<T>(body);
}

export const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
const site = (r: { data: MySite }) => r.data;

/** null when they haven't started a website yet. */
export async function fetchMySite(): Promise<MySite | null> {
  try {
    return site(await call<{ data: MySite }>("/api/me/site"));
  } catch (e) {
    if (e instanceof SiteError && e.status === 404) {
      // The remembered website may have been deleted: forget it and use the oldest instead.
      if (getCurrentSite()) {
        setCurrentSite(null);
        return fetchMySite();
      }
      return null;
    }
    throw e;
  }
}

/** One line about each website, for the "Your websites" page. */
export type MySiteSummary = {
  id: string;
  title: string;
  name: string | null;
  templateKey: string;
  logoPath: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  newEnquiries: number;
  orderCount: number;
  /** What paid orders have earned the business, in kobo (use formatNaira). */
  earned: number;
  productCount: number;
};
export type MySiteList = { sites: MySiteSummary[]; limit: number; canCreate: boolean };

export const fetchMySites = () => call<{ data: MySiteList }>("/api/me/sites").then((r) => r.data);

/** Deletes a website. The API refuses while it has orders. */
export const deleteMySite = (id: string) => call<{ message: string }>(`/api/me/sites/${id}`, json("DELETE"));

/** Starts a website, and makes it the one being worked on. */
export const startSite = (input: { template_key: string; mode: "light" | "dark"; title: string; name?: string }) =>
  call<{ data: MySite }>("/api/me/site", json("POST", input)).then((r) => {
    setCurrentSite(r.data.id);
    return site(r);
  });

export const saveSite = (input: Partial<{ mode: "light" | "dark"; grain: "off" | "subtle" | "film" | null; colors: Record<string, string>; title: string; tagline: string | null; contact: MySite["contact"]; footer: SiteFooter | null; nav: SiteNav | null; name: string | null; logo_path: string | null; logo_spec: LogoSpec | null; favicon_path: string | null }>) =>
  call<{ data: MySite }>("/api/me/site", json("PATCH", input)).then(site);

export const saveSocial = (links: Record<string, string>) => call<{ data: MySite }>("/api/me/site/social", json("PUT", { links })).then(site);

/** Moves the website to another design. Pages and words become the new design's; the business details and products stay. */
export const switchDesign = (templateKey: string) => call<{ data: MySite; message: string }>("/api/me/site/template", json("POST", { template_key: templateKey }));

/** Back to the design before the last change, with the owner's words as they were. */
export const undoDesign = () => call<{ data: MySite; message: string }>("/api/me/site/template/undo", json("POST"));

/** One step back or forward in the builder (not just the design). The server keeps the history. */
export const undoEdit = () => call<{ data: MySite; message: string }>("/api/me/site/undo", json("POST"));
export const redoEdit = () => call<{ data: MySite; message: string }>("/api/me/site/redo", json("POST"));

/** AI writes the website's empty [bracketed] parts from what the owner says about the business. Nothing is published. */
export type AiFillResult = { data: MySite; filled: number; remaining: number; message: string };
export const aiFillSite = (description: string, sectionId?: number) =>
  call<AiFillResult>("/api/me/site/ai-fill", json("POST", { description, ...(sectionId ? { section_id: sectionId } : {}) }));

export const publishSite = () => call<{ data: MySite; message: string }>("/api/me/site/publish", json("POST"));

/** A temporary link to the draft website, for showing it to someone before it is published. */
export type PreviewLink = { token: string; expiresAt: string };

export const getPreviewLink = () => call<{ data: PreviewLink | null }>("/api/me/site/preview-link").then((r) => r.data);

export const makePreviewLink = (minutes: number) => call<{ data: PreviewLink }>("/api/me/site/preview-link", json("POST", { minutes })).then((r) => r.data);

export const stopPreviewLink = () => call<unknown>("/api/me/site/preview-link", json("DELETE"));

export const addPage = (title: string) => call<{ data: MySite; created: number }>("/api/me/site/pages", json("POST", { title }));

export const savePage = (id: number, input: Partial<{ title: string; slug: string; is_visible: boolean; show_in_menu: boolean; menu_parent: string | null; seo_title: string | null; seo_description: string | null }>) =>
  call<{ data: MySite }>(`/api/me/site/pages/${id}`, json("PATCH", input)).then(site);

export const deletePage = (id: number) => call<{ data: MySite }>(`/api/me/site/pages/${id}`, json("DELETE")).then(site);

export const orderPages = (ids: number[]) => call<{ data: MySite }>("/api/me/site/pages/order", json("POST", { ids })).then(site);

export const addSection = (pageId: number, input: { type: string; variant: string; content?: Record<string, unknown>; settings?: Record<string, boolean | number | string> }) =>
  call<{ data: MySite }>(`/api/me/site/pages/${pageId}/sections`, json("POST", input)).then(site);

export const saveSection = (id: number, input: Partial<{ variant: string; is_visible: boolean; content: Record<string, unknown>; settings: Record<string, boolean | number | string> }>) =>
  call<{ data: MySite }>(`/api/me/site/sections/${id}`, json("PATCH", input)).then(site);

/** This copy stops following the other pages' copies and keeps what it says now. */
export const unlinkSection = (id: number) => call<{ data: MySite }>(`/api/me/site/sections/${id}/unlink`, json("POST")).then(site);

/** Sends one picture. The address it answers with is what a section keeps. */
export async function uploadSitePhoto(file: File): Promise<string> {
  const form = new FormData();
  form.append("photo", file);
  let res: Response;
  try {
    res = await fetch("/api/me/site/photos", { method: "POST", body: form, headers: { Accept: "application/json", ...siteHeaders() }, cache: "no-store" });
  } catch {
    throw new SiteError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new SiteError(Object.values(errors)[0]?.[0] ?? body?.message ?? "The photo could not be saved. Please try again.", res.status, errors);
  }
  return body.data.url as string;
}

export type StockPhoto = { id: number | string; thumb: string; alt: string; photographer: string; pageUrl: string | null; width: number | null; height: number | null };

/** One page of free photos. With no search it gives the picks of the day. A 503 means free photos are not switched on. */
export const searchStockPhotos = (q: string, page: number) =>
  call<{ data: StockPhoto[]; page: number; hasMore: boolean }>(`/api/me/site/stock-photos?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page) })}`);

/** Copies one free photo to the website's own storage and answers with its address, like an upload does. */
export const pickStockPhoto = (id: number | string) =>
  call<{ data: { url: string } }>("/api/me/site/stock-photos/use", json("POST", { id })).then((r) => r.data.url);

export const deleteSection = (id: number) => call<{ data: MySite }>(`/api/me/site/sections/${id}`, json("DELETE")).then(site);

export const orderSections = (pageId: number, ids: number[]) => call<{ data: MySite }>(`/api/me/site/pages/${pageId}/sections/order`, json("POST", { ids })).then(site);

/* ------------------------------ what the builder offers ------------------------------ */

export type TemplateInfo = {
  key: string;
  name: string;
  category: string;
  blurb: string;
  accent: string;
  mode: "light" | "dark";
  pages: { key: string; title: string }[];
};

/** The designs that are finished, and the kinds of website they cover. The API decides what is listed. */
export type TemplateCatalogue = { categories: string[]; templates: TemplateInfo[]; retired?: { key: string; name: string; category: string }[] };

export const fetchTemplates = () => call<{ data: TemplateCatalogue }>("/api/site-templates").then((r) => r.data);

export const SECTION_TYPES: { type: string; label: string }[] = [
  { type: "hero", label: "Hero" },
  { type: "about", label: "About" },
  { type: "timeline", label: "History timeline" },
  { type: "services", label: "Services" },
  { type: "projects", label: "Projects" },
  { type: "listings", label: "Listings" },
  { type: "products", label: "Products" },
  { type: "gallery", label: "Gallery" },
  { type: "beforeafter", label: "Before and after" },
  { type: "video", label: "Video" },
  { type: "audio", label: "Audio or podcast" },
  { type: "reviews", label: "Reviews" },
  { type: "team", label: "Team" },
  { type: "careers", label: "Careers" },
  { type: "pricing", label: "Pricing" },
  { type: "stats", label: "Numbers" },
  { type: "steps", label: "Steps" },
  { type: "events", label: "Events" },
  { type: "news", label: "Blog or news" },
  { type: "give", label: "Giving" },
  { type: "faq", label: "Questions" },
  { type: "contact", label: "Contact" },
  { type: "map", label: "Map" },
  { type: "hours", label: "Opening hours" },
  { type: "branches", label: "Branches" },
  { type: "cta", label: "Call to action" },
  { type: "announcement", label: "Announcement bar" },
  { type: "countdown", label: "Countdown" },
  { type: "text", label: "Text" },
  { type: "policy", label: "Policy page" },
  { type: "downloads", label: "Downloads" },
  { type: "booking", label: "Booking form" },
  { type: "menu", label: "Menu" },
  { type: "categories", label: "Shop by category" },
  { type: "promos", label: "Promo banners" },
  { type: "sale", label: "Flash sale" },
  { type: "logos", label: "Brands" },
  { type: "books", label: "Books" },
  { type: "sermons", label: "Sermons" },
  { type: "ministries", label: "Groups" },
  { type: "albums", label: "Photo albums" },
  { type: "social", label: "Follow us" },
  { type: "signup", label: "Email signup" },
  { type: "rsvp", label: "Events and tickets" },
  { type: "form", label: "Form" },
];

/** Sections only some designs have. Each lists itself here, and only those offer them. */
/** Hearth and the designs built on its sections. */
export const HEARTH_FAMILY: string[] = ["hearth", "cornerstone", "lumen", "beacon", "shelf"];
export const BOOK_DESIGNS: string[] = ["hearth", "cornerstone", "lumen", "beacon", "shelf"];
export const ALBUM_DESIGNS: string[] = ["hearth", "cornerstone", "lumen", "beacon", "shelf", "lens"];
export const SOCIAL_DESIGNS: string[] = ["hearth", "cornerstone", "lumen", "beacon", "shelf"];

/** Sections only online shops have. Each shop design lists itself in STORE_DESIGNS, and only those offer these. */
export const STORE_SECTION_TYPES = ["categories", "promos", "sale", "logos"];
export const STORE_DESIGNS: string[] = ["home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow"];

/** A button an owner can set up in a section: the name of its words, what to call it, and what it does when nothing is chosen. */
export type ButtonSpec = { key: string; title: string; usual: string; look: "filled" | "outline" | "plain" };

const CONTACT_BUTTON_DESIGNS = ["feast", "bakery", "tech", "mall", "muse", "fashion", "swift", "hush", "home", "studio", "salon", "market", "glow", "lens", "dwell", "aura", "volt", "hearth", "cornerstone", "lumen", "beacon", "shelf"];
const CTA_BUTTON_DESIGNS = ["dwell", "orbit", "hearth", "cornerstone", "lumen", "beacon", "shelf", "feast", "bakery", "tech", "mall", "muse", "fashion", "swift", "hush", "home", "studio", "salon", "market", "glow"];

/** Whether this hero can run edge to edge or stay in a box. The photo heroes of the shop designs can; the others already do or have no room to. */
export function hasWidthChoice(type: string, variant: string, template: string): boolean {
  if (type === "rsvp" || type === "form") return false;
  if (template === "orbit" && type === "contact" && variant === "card") return false;
  if (template === "orbit" && type === "hero") return true;
  if (template === "orbit" && (type === "hero" || type === "cta" || type === "services" || type === "logos" || type === "text" || variant === "feature" || variant === "intro" || variant === "screens")) return false;
  if (type === "promos") return variant === "wide" && ["bakery", "hush", "market", "glow", "swift", "fashion", "tech", "mall", "home"].includes(template);
  if (type === "sale") return ["bakery", "hush", "market", "glow", "swift", "fashion", "tech", "mall", "home"].includes(template);
  if (type === "hero" && (variant === "over" || variant === "slides") && (BORROWED.hero ?? []).some((b) => b.key === variant && b.to.includes(template))) return true;
  if (type !== "hero") return true;
  if (template === "shelf") return true;
  if (variant === "slider") return ["bakery", "hush", "market", "glow", "swift", "fashion", "tech"].includes(template);
  if (variant === "banner") return ["bakery", "hush", "market", "glow", "swift", "home"].includes(template);
  if (variant === "spotlight") return template === "glow";
  if (variant === "occasions") return template === "bakery";
  if (variant === "bar") return template === "hush";
  if (variant === "rail") return template === "swift";
  return false;
}

/** The buttons of this section that have the full set of choices (words, destination, icon, look). */
/** `menuCustom`: the owner has made their own menu, whose buttons replace the one at the top of every page. */
export function buttonsFor(type: string, variant: string, template: string, home = false, menuCustom = false): ButtonSpec[] {
  const own = ownButtonsFor(type, variant, template);
  if (type === "hero" && home && HEADER_BUTTON[template] && !menuCustom) {
    own.push({ key: "headerLabel", title: "Button at the top of every page", usual: HEADER_BUTTON[template][1], look: "filled" });
  }
  if (type === "hero" && home && HEARTH_FAMILY.includes(template)) {
    own.push({ key: "announcementLabel", title: "Link in the thin bar at the very top (the bar shows when it has words)", usual: "your visit section", look: "plain" });
  }
  return own;
}

/** The button in each design's header: its usual words and where it goes. Its settings are kept in the home page's hero. */
const HEADER_BUTTON: Record<string, [string, string]> = {
  orbit: ["Contact us", "your contact page"],
  aura: ["Get a free quote", "your quote section"], bakery: ["Order now", "my shop"], fashion: ["Chat on Rezlify", "Chat on Rezlify"],
  feast: ["Reserve a table", "your booking section"], home: ["Chat on Rezlify", "Chat on Rezlify"],
  hush: ["Order now", "my shop"], lens: ["Book a date", "your booking section"], dwell: ["Call us", "your phone"], mall: ["Chat on Rezlify", "Chat on Rezlify"], market: ["Shop now", "my shop"], glow: ["Shop now", "my shop"],
  muse: ["Book now", "your booking section"], studio: ["Book now", "your booking section"], salon: ["Book now", "your booking section"], swift: ["Order now", "my shop"],
  tech: ["Chat on Rezlify", "Chat on Rezlify"], volt: ["Get a quote", "your quote section"],
  hearth: ["Give", "your giving section"],
  cornerstone: ["Give", "your giving section"],
  lumen: ["Visit", "your visit section"],
  beacon: ["Watch", "your messages page"],
  shelf: ["Books", "your books page"],
};

function ownButtonsFor(type: string, variant: string, template: string): ButtonSpec[] {
  if (type === "countdown") return [{ key: "primaryLabel", title: "Button (shows once you add words)", usual: "your contact page", look: "filled" }];
  if (template === "orbit" && type === "about" && variant === "feature") return [{ key: "buttonLabel", title: "Link under the words", usual: "your What we do page", look: "plain" }];
  // The house agent's openings and band have the same buttons on every design.
  if (type === "hero" && variant === "finder") return [];
  if (type === "hero" && variant === "onehome") return [{ key: "primaryLabel", title: "Button", usual: "your viewing page", look: "filled" }];
  if (type === "hero" && variant === "agent") return [{ key: "primaryLabel", title: "Main button", usual: "See homes", look: "filled" }, { key: "secondaryLabel", title: "Second button", usual: "Call us", look: "outline" }];
  if (type === "cta" && variant === "landlord") return [{ key: "buttonLabel", title: "Button", usual: "your landlords page", look: "filled" }];
  if (type === "products") return [{ key: "seeAllLabel", title: "Button under the products, like See all products (shows once you add words)", usual: "my shop page", look: "outline" }];
  if (type === "cta" && CTA_BUTTON_DESIGNS.includes(template)) return [{ key: "buttonLabel", title: "Button", usual: "this design's usual place", look: "filled" }];
  if (type === "sale" && STORE_DESIGNS.includes(template)) return [{ key: "buttonLabel", title: "Button", usual: "the product, or my shop", look: "filled" }];
  if (type === "hero" && STORE_DESIGNS.includes(template) && !["slider", "grid", "tiles", "duo", "aisles"].includes(variant)) {
    return [
      { key: "primaryLabel", title: "Main button", usual: "My shop", look: "filled" },
      { key: "secondaryLabel", title: "Second button", usual: "Chat on Rezlify", look: "outline" },
    ];
  }
  const HERO_BUTTONS: Record<string, [string, string]> = {
    orbit: ["Start a project", "See what we do"],
    
    muse: ["Book now", "See the lookbook"],
    feast: ["Reserve a table", "See the menu"],
    studio: ["Book now", "See our prices"],
    salon: ["Book now", "See prices"],
    lens: ["Book a date", "See my work"],
    dwell: ["See homes", "Call us"],
    aura: ["Get a free quote", "Message us"],
    volt: ["Get a free quote", "Message us"],
    hearth: ["Plan your visit", "Watch a message"],
    cornerstone: ["Plan your visit", "Watch a message"],
    lumen: ["Watch now", "More sermons"],
    beacon: ["I’m new", "Watch"],
    shelf: ["Buy now", "Read free sample"],
  };
  if (type === "hero" && HERO_BUTTONS[template]) {
    return [
      { key: "primaryLabel", title: "Main button", usual: HERO_BUTTONS[template][0], look: "filled" },
      { key: "secondaryLabel", title: "Second button", usual: HERO_BUTTONS[template][1], look: "outline" },
    ];
  }
  if (type === "give") {
    return [
      { key: "primaryLabel", title: "Button", usual: "the giving page", look: "filled" },
    ];
  }
  if (type === "about" && HEARTH_FAMILY.includes(template)) return [{ key: "buttonLabel", title: "Button under the mission (shows once you add words)", usual: "your about page", look: "outline" }];
  if (type === "contact" && (variant === "default" || !variant) && CONTACT_BUTTON_DESIGNS.includes(template)) {
    return [{ key: "buttonLabel", title: "Button", usual: "chat, directions or WhatsApp", look: "filled" }];
  }
  return [];
}

/** Kinds of section Orbit has no look for, so it does not offer them. */
const ORBIT_WITHOUT = ["products", "events", "give"];

/** The kinds of section an owner may add to a page of this design. */
/** Words that differ on a church design. */
const HEARTH_LABELS: Record<string, string> = { books: "Sermon books", ministries: "Ministries", hours: "Service times" };

/** Kinds the designs have no look of their own for. */
const SHARED_ONLY = ["sermons", "ministries", "video", "hours", "branches", "news", "projects", "policy", "listings", "timeline", "beforeafter", "audio", "downloads", "countdown", "announcement", "careers"];

/** Designs no longer on offer. Sites already on them keep the list they had. */
const RETIRED_DESIGNS = ["studio", "volt", "aura"];

/** The kinds of section an owner may add to a page: every section on every design. */
export const sectionTypesFor = (template?: string) => {
  if (template !== undefined && RETIRED_DESIGNS.includes(template)) return ownSectionTypesFor(template);
  return template !== undefined && HEARTH_FAMILY.includes(template) ? SECTION_TYPES.map((t) => (HEARTH_LABELS[t.type] ? { ...t, label: HEARTH_LABELS[t.type] } : t)) : SECTION_TYPES;
};

/** The kinds a design draws in its own way. The AI builder chooses from these. */
export const ownSectionTypesFor = (template?: string) =>
  SECTION_TYPES.filter((t) => !SHARED_ONLY.includes(t.type) || (template === "dwell" && t.type === "listings")).filter((t) => (template !== "orbit" || !ORBIT_WITHOUT.includes(t.type)) && (t.type !== "books" || (template !== undefined && BOOK_DESIGNS.includes(template))) && (t.type !== "albums" || (template !== undefined && ALBUM_DESIGNS.includes(template))) && (t.type !== "social" || (template !== undefined && SOCIAL_DESIGNS.includes(template))) && (t.type !== "signup" || template === "orbit" || (template !== undefined && SOCIAL_DESIGNS.includes(template))) && (!STORE_SECTION_TYPES.includes(t.type) || (t.type === "logos" && template === "orbit") || (template !== undefined && STORE_DESIGNS.includes(template))));

/** The looks a section can switch between. The first one is what a new section starts with. */
export const SECTION_VARIANTS: Record<string, { key: string; label: string }[]> = {
  announcement: [
    { key: "bar", label: "Solid bar" },
    { key: "moving", label: "Moving strip" },
    { key: "card", label: "Notice card" },
    { key: "float", label: "Corner notice" },
  ],
  careers: [
    { key: "rows", label: "Job list" },
    { key: "cards", label: "Job cards" },
    { key: "open", label: "Click to open" },
    { key: "photo", label: "Photo beside the list" },
  ],
  audio: [
    { key: "list", label: "Episode list" },
    { key: "latest", label: "Newest one first, large" },
    { key: "covers", label: "Cover cards" },
    { key: "player", label: "Player with playlist" },
  ],
  downloads: [
    { key: "rows", label: "File list" },
    { key: "cards", label: "File cards" },
    { key: "groups", label: "Grouped under headings" },
    { key: "buttons", label: "Large buttons" },
  ],
  countdown: [
    { key: "boxes", label: "Number boxes" },
    { key: "band", label: "Colour band" },
    { key: "photo", label: "Over a photo" },
    { key: "days", label: "One big number of days" },
  ],
  listings: [
    { key: "cards", label: "Photo cards" },
    { key: "rows", label: "Wide rows" },
    { key: "filter", label: "Tall photos with filters" },
    { key: "sheet", label: "Price list" },
  ],
  timeline: [
    { key: "line", label: "Line down the side" },
    { key: "zigzag", label: "Left and right" },
    { key: "strip", label: "Swipe across" },
    { key: "years", label: "Big years" },
  ],
  beforeafter: [
    { key: "slider", label: "Drag to compare" },
    { key: "pair", label: "Side by side" },
    { key: "switch", label: "Tap to switch" },
    { key: "inset", label: "Small before photo" },
  ],
  news: [
    { key: "cards", label: "Photo cards" },
    { key: "lead", label: "One lead story" },
    { key: "list", label: "Dated list" },
    { key: "notices", label: "Notices without photos" },
  ],
  projects: [
    { key: "tiles", label: "Words over photos" },
    { key: "rows", label: "Story rows" },
    { key: "filter", label: "Cards with filters" },
    { key: "index", label: "Name list" },
  ],
  policy: [
    { key: "document", label: "Numbered page" },
    { key: "contents", label: "Contents at the side" },
    { key: "folds", label: "Folding list" },
    { key: "cards", label: "Cards" },
  ],
  video: [
    { key: "feature", label: "One large video" },
    { key: "cards", label: "Video cards" },
    { key: "playlist", label: "Playlist beside a large video" },
    { key: "beside", label: "Video beside words" },
  ],
  hours: [
    { key: "list", label: "Words beside the list" },
    { key: "cards", label: "A card for each day" },
    { key: "strip", label: "One band" },
    { key: "photo", label: "Photo beside the list" },
  ],
  branches: [
    { key: "cards", label: "Photo cards" },
    { key: "rows", label: "Rows" },
    { key: "map", label: "List and map" },
    { key: "tiles", label: "Words over photos" },
  ],
  rsvp: [
    { key: "cards", label: "Event cards" },
    { key: "big", label: "One big event" },
    { key: "list", label: "Simple list" },
  ],
  form: [
    { key: "inline", label: "Filled on the page" },
    { key: "photo", label: "Photo and a button" },
  ],
  sale: [
    { key: "default", label: "Light band" },
    { key: "dark", label: "Dark band" },
    { key: "photo", label: "Photo card with the words over the picture" },
    { key: "slim", label: "Slim strip, one line" },
  ],
  promos: [
    { key: "default", label: "Side by side, picture at the end" },
    { key: "photo", label: "Photo cards with the words over the picture" },
    { key: "wide", label: "Wide banners, one under another" },
  ],
  contact: [
    { key: "default", label: "This design's own layout" },
    { key: "cards", label: "A card for each way to reach you, map underneath" },
    { key: "form", label: "Message form beside your details" },
    { key: "map", label: "Big map with your details on it" },
  ],
  hero: [
    { key: "photo-overlay", label: "Photo with text on it" },
    { key: "centered", label: "Centered headline" },
    { key: "split", label: "Text and photo side by side" },
    { key: "photo-strip", label: "Sliding photo strip" },
  ],
};

/** Looks that belong to one design. They replace the general list for that kind of section. */
export const TEMPLATE_VARIANTS: Record<string, Record<string, { key: string; label: string }[]>> = {
  orbit: {
    hero: [
      { key: "slides", label: "Sliding photos with the words over them" },
      { key: "or-split", label: "Words beside one photo" },
      { key: "or-wide", label: "Centred headline over a wide photo" },
      { key: "or-row", label: "Headline over a row of photos" },
      { key: "or-wall", label: "Words beside a wall of photos" },
    ],
    services: [{ key: "titled", label: "Photo cards with big titles" }, { key: "showcase", label: "Two pictures, one set lower, with a name under each" }],
    logos: [{ key: "strip", label: "A title with a line of logos" }, { key: "grid", label: "Boxes" }],
    about: [
      { key: "feature", label: "Dark card beside a photo" },
      { key: "rows", label: "Photos and words, taking turns" },
      { key: "split", label: "Photo beside your story" },
      { key: "intro", label: "Page opening with a wide photo" },
      { key: "screens", label: "App screenshots beside words" },
    ],
    text: [
      { key: "statement", label: "Big words that fill in as you scroll" },
      { key: "lead", label: "Large paragraphs in the middle" },
    ],
    cta: [
      { key: "photo", label: "Dark band over a photo" },
      { key: "centered", label: "Soft band with a button" },
    ],
    steps: [
      { key: "photos", label: "Numbered steps with photos, taking turns" },
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "A numbered list" },
    ],
    contact: [
      { key: "card", label: "Form on a white card beside a photo" },
      { key: "form", label: "Message form beside your details" },
      { key: "cards", label: "A card for each way to reach you, map underneath" },
      { key: "map", label: "Big map with your details on it" },
    ],
    faq: [
      { key: "lift", label: "Full-width questions that lift" },
      { key: "list", label: "Questions beside the title" },
      { key: "stacked", label: "Questions under a centred title" },
    ],
    signup: [{ key: "footer", label: "At the bottom of every page (keep it on the Home page)" }],
  },
  hearth: {
    services: [{ key: "default", label: "Day and time cards" }, { key: "offer", label: "Cards of what you offer" }],
    hero: [
      { key: "tilted", label: "Headline beside two tilted photos" },
      { key: "over", label: "Words in the middle of one big photo" },
      { key: "slides", label: "Sliding photos with the words over them" },
      { key: "strip", label: "Big words with a row of photos below" },
    ],
    ministries: [
      { key: "tiles", label: "Cards with photos" },
      { key: "tabs", label: "Tabs with one big photo" },
      { key: "quad", label: "Two across, words over photos" },
      { key: "rows", label: "A simple list" },
    ],
    cta: [
      { key: "banner", label: "Banner card" },
      { key: "split", label: "Words beside a photo" },
      { key: "photo", label: "Words over a big photo" },
      { key: "strip", label: "A slim bar with a button" },
    ],
    social: [
      { key: "pills", label: "Round-ended links" },
      { key: "tiles", label: "Tiles in a grid" },
      { key: "line", label: "One line of links" },
    ],
    signup: [
      { key: "simple", label: "Card with name and email" },
      { key: "split", label: "Words beside the form" },
      { key: "bar", label: "A slim bar" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "quote", label: "One big quote with arrows" },
      { key: "wall", label: "A wall of cards" },
    ],
    faq: [
      { key: "list", label: "Questions that open" },
      { key: "beliefs", label: "Numbered, like What we believe" },
    ],
    events: [
      { key: "list", label: "Stacked cards with a photo" },
      { key: "three", label: "Three across, photo on top" },
      { key: "rows", label: "Date rows, no photos" },
      { key: "slide", label: "A row that slides sideways" },
    ],
    about: [
      { key: "mission", label: "Mission statement card" },
      { key: "split", label: "Words beside a photo" },
      { key: "band", label: "One big statement" },
      { key: "photoquote", label: "Words over a photo" },
    ],
    steps: [
      { key: "default", label: "Icon cards" },
      { key: "compact", label: "Small cards, two or three across" },
      { key: "row", label: "A row that slides sideways" },
      { key: "list", label: "A numbered list" },
    ],
    sermons: [
      { key: "featured", label: "One large message and the rest below" },
      { key: "grid", label: "Cards in a grid" },
      { key: "list", label: "A list with Watch and Listen" },
      { key: "player", label: "A player with a playlist" },
    ],
    books: [
      { key: "shelf", label: "A shelf of covers" },
      { key: "featured", label: "One large book and the rest below" },
      { key: "list", label: "A list with the story of each book" },
    ],
    albums: [
      { key: "cards", label: "Album cards" },
      { key: "strip", label: "A sliding strip" },
      { key: "mosaic", label: "One big album and the rest around it" },
      { key: "masonry", label: "Staggered, like a pinboard" },
    ],
  },
  dwell: {
    hero: [
      { key: "finder", label: "Search for a home: rent or buy, area and budget" },
      { key: "onehome", label: "One home filling the opening, with its total" },
      { key: "agent", label: "Your photo across the opening, with words over it" },
    ],
    listings: [
      { key: "homes", label: "Homes with the cost to move in" },
      { key: "movein", label: "What you pay on day one" },
      { key: "cards", label: "Photo cards" },
      { key: "rows", label: "Wide rows" },
      { key: "filter", label: "Tall photos with filters" },
      { key: "sheet", label: "Price list" },
    ],
    booking: [
      { key: "viewing", label: "Pick a viewing day and time" },
      { key: "centred", label: "Centred form" },
      { key: "photo", label: "Form with a photo beside it" },
      { key: "choose", label: "Tap a service" },
    ],
    services: [{ key: "areas", label: "Areas you cover" }, { key: "default", label: "Day and time cards" }],
    about: [{ key: "agent", label: "Meet the agent" }],
    cta: [{ key: "landlord", label: "Band for landlords" }, { key: "band", label: "Coloured band" }, { key: "centered", label: "Centred card" }],
    gallery: [{ key: "grid", label: "Even grid" }, { key: "mosaic", label: "First photo big" }],
    reviews: [{ key: "cards", label: "Kind words" }],
    faq: [{ key: "list", label: "Questions beside the title" }],
    steps: [{ key: "cards", label: "Numbered cards" }, { key: "list", label: "A numbered list" }],
    team: [{ key: "cards", label: "Big photo cards" }],
    contact: [
      { key: "find", label: "Map beside your details" },
      { key: "cards", label: "A card for each way to reach you, map underneath" },
      { key: "form", label: "Message form beside your details" },
      { key: "map", label: "Big map with your details on it" },
    ],
  },
  lens: {
    hero: [
      { key: "reel", label: "Through a camera: viewfinder and shutter button" },
      { key: "you", label: "Just you: one picture with your name on it" },
      { key: "beside", label: "Words beside one photo" },
    ],
    about: [
      { key: "statement", label: "Big statement and numbers" },
      { key: "portrait", label: "Your portrait, story and numbers" },
    ],
    gallery: [
      { key: "work", label: "Contact sheet with filters" },
      { key: "strip", label: "Sliding film strip" },
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
      { key: "lookbook", label: "Magazine lookbook" },
    ],
    text: [{ key: "ticker", label: "Sliding words" }],
    pricing: [
      { key: "list", label: "List with hover photos" },
      { key: "cards", label: "Package cards" },
    ],
    booking: [
      { key: "calendar", label: "Calendar: pick a date" },
      { key: "enquiry", label: "Open dates beside a form" },
      { key: "centred", label: "Centred form" },
      { key: "photo", label: "Form with a photo beside it" },
      { key: "choose", label: "Tap a service" },
    ],
    steps: [{ key: "cards", label: "Numbered cards" }, { key: "list", label: "A numbered list" }],
    reviews: [{ key: "cards", label: "Kind words" }, { key: "spotlight", label: "One big review, others smaller" }],
    faq: [{ key: "list", label: "Questions beside the title" }, { key: "stacked", label: "Questions under a centred title" }],
    team: [{ key: "cards", label: "Big photo cards" }],
    cta: [{ key: "band", label: "Coloured band" }, { key: "centered", label: "Centred card" }],
    contact: [
      { key: "find", label: "Map beside your details" },
      { key: "cards", label: "A card for each way to reach you, map underneath" },
      { key: "form", label: "Message form beside your details" },
      { key: "map", label: "Big map with your details on it" },
    ],
    albums: [{ key: "cards", label: "Album cards" }],
  },
  aura: {
    hero: [{ key: "aurora", label: "Headline, photo and problem picker" }],
    about: [{ key: "statement", label: "Big statement and numbers" }],
    gallery: [{ key: "work", label: "Work photos with captions" }],
  },
  volt: {
    hero: [{ key: "glow", label: "Big headline, photo and floating notes" }],
    text: [{ key: "ticker", label: "Sliding words" }],
    gallery: [{ key: "work", label: "Work photos with captions" }],
  },
  studio: {
    hero: [
      { key: "split", label: "Headline beside a photo" },
      { key: "banner", label: "Words over one big photo" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
      { key: "lookbook", label: "Magazine lookbook" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
    pricing: [
      { key: "list", label: "Rows" },
      { key: "cards", label: "Cards with big prices" },
    ],
    team: [
      { key: "cards", label: "Big photo cards" },
      { key: "list", label: "Compact list" },
    ],
  },
  salon: {
    hero: [
      { key: "bar", label: "Big photo with a booking bar: service, day and time" },
      { key: "arches", label: "Centred headline over three arch photos" },
      { key: "hours", label: "Photo beside your opening times" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
      { key: "lookbook", label: "Magazine lookbook" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
    pricing: [
      { key: "list", label: "Rows" },
      { key: "cards", label: "Cards with big prices" },
    ],
    team: [
      { key: "cards", label: "Big photo cards" },
      { key: "list", label: "Compact list" },
    ],
  },
  muse: {
    hero: [
      { key: "split", label: "Headline beside a photo" },
      { key: "banner", label: "Words over one big photo" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
      { key: "lookbook", label: "Magazine lookbook" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
    pricing: [
      { key: "list", label: "Rows" },
      { key: "cards", label: "Cards with big prices" },
    ],
    team: [
      { key: "cards", label: "Big photo cards" },
      { key: "list", label: "Compact list" },
    ],
  },
  feast: {
    hero: [
      { key: "split", label: "Headline beside a photo" },
      { key: "banner", label: "Words over one big photo" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
      { key: "lookbook", label: "Magazine lookbook" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
    menu: [
      { key: "list", label: "Menu list with prices" },
      { key: "cards", label: "Cards with photos" },
    ],
  },
  home: {
    hero: [
      { key: "rooms", label: "Headline beside three photos" },
      { key: "banner", label: "Words over one big photo" },
      { key: "feature", label: "Headline beside a photo, with one of your products on it" },
      { key: "grid", label: "Heading above one tall and two small room tiles" },
    ],
    products: [
      { key: "shop", label: "With tabs, search and price filter" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  tech: {
    hero: [
      { key: "slider", label: "Slider: slides with their own words and photo" },
      { key: "dark", label: "Spotlight: dark panel with a big photo" },
      { key: "showcase", label: "Showcase: headline beside four of your products" },
      { key: "split", label: "Spotlight, light panel" },
    ],
    categories: [
      { key: "round", label: "Round pictures in a row" },
      { key: "default", label: "Big picture cards" },
    ],
    sale: [
      { key: "dark", label: "Dark band" },
      { key: "default", label: "Light band" },
      { key: "photo", label: "Photo card with the words over the picture" },
      { key: "slim", label: "Slim strip, one line" },
    ],
    products: [
      { key: "shop", label: "With tabs, search and price filter" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  mall: {
    hero: [
      { key: "slider", label: "Category menu beside a slider" },
      { key: "menu", label: "Category menu beside one banner" },
      { key: "tiles", label: "Banner with two offer tiles beside it" },
      { key: "strip", label: "Banner with four of your products under it" },
      { key: "wide", label: "Banner across the whole width" },
    ],
    products: [
      { key: "shop", label: "With tabs, search and price filter" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  fashion: {
    hero: [
      { key: "slider", label: "Full-width sliding banner" },
      { key: "duo", label: "Two category panels, like Women and Men" },
      { key: "centered", label: "Centered headline over three tall photos" },
      { key: "split", label: "Headline beside one tall photo" },
    ],
    categories: [
      { key: "tall", label: "Tall picture cards" },
      { key: "default", label: "Picture cards with names below" },
    ],
    products: [
      { key: "shop", label: "With tabs, search and price filter" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  hush: {
    hero: [
      { key: "plate", label: "Dark panel with a big round plate" },
      { key: "slider", label: "Full-width sliding banner" },
      { key: "banner", label: "One wide photo with words on it" },
      { key: "centered", label: "Centered headline over three round dishes" },
      { key: "bar", label: "Big photo with an order bar underneath" },
      { key: "combos", label: "Headline above meal-deal cards with prices" },
      { key: "craving", label: "Dark panel with big words for each part of the menu" },
    ],
    categories: [
      { key: "tall", label: "Tall picture cards" },
      { key: "default", label: "Picture cards with names below" },
    ],
    products: [
      { key: "shop", label: "With category chips and search" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  bakery: {
    hero: [
      { key: "split", label: "Soft panel with one tall cake photo" },
      { key: "slider", label: "Full-width sliding banner" },
      { key: "banner", label: "One wide photo with words on it" },
      { key: "centered", label: "Centered headline over three arched photos" },
      { key: "board", label: "Words beside a dark board of today's bakes and prices" },
      { key: "occasions", label: "Big photo with a bar to pick the occasion" },
      { key: "fresh", label: "Photo with a round stamp and a few promises" },
    ],
    categories: [
      { key: "tall", label: "Tall picture cards" },
      { key: "default", label: "Picture cards with names below" },
    ],
    products: [
      { key: "shop", label: "With category chips and search" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  market: {
    hero: [
      { key: "split", label: "Soft panel with a photo and a delivery promise" },
      { key: "slider", label: "Full-width sliding banner" },
      { key: "banner", label: "One wide photo with words on it" },
      { key: "basket", label: "Words beside four of your products with prices" },
      { key: "aisles", label: "Big search box with quick links to your aisles" },
      { key: "deal", label: "Deal of the day: a product, its price and what you save" },
    ],
    categories: [
      { key: "default", label: "Picture cards with names below" },
      { key: "tall", label: "Tall picture cards" },
    ],
    products: [
      { key: "shop", label: "With category chips and search" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  glow: {
    hero: [
      { key: "split", label: "Soft panel with a photo and a delivery promise" },
      { key: "slider", label: "Full-width sliding banner" },
      { key: "banner", label: "One wide photo with words on it" },
      { key: "spotlight", label: "Centred words over a photo, with three promises" },
      { key: "collection", label: "One tall photo and two category cards" },
      { key: "ritual", label: "Centred headline with round product picks" },
    ],
    categories: [
      { key: "default", label: "Picture cards with names below" },
      { key: "tall", label: "Tall picture cards" },
    ],
    products: [
      { key: "shop", label: "With category chips and search" },
      { key: "plain", label: "Plain grid" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
  swift: {
    hero: [
      { key: "compact", label: "Compact dark card with a round dish" },
      { key: "slider", label: "Full-width sliding banner" },
      { key: "banner", label: "One wide photo with words on it" },
      { key: "search", label: "Big search box with menu chips" },
      { key: "card", label: "Photo with a floating card showing how your order moves" },
      { key: "rail", label: "Photo banner with a row of your dishes over its edge" },
      { key: "promise", label: "Dark panel with one huge promise and a few facts" },
    ],
    categories: [
      { key: "tall", label: "Tall picture cards" },
      { key: "default", label: "Picture cards with names below" },
    ],
    products: [
      { key: "shop", label: "Rows with category chips and search" },
      { key: "plain", label: "Rows only" },
    ],
    about: [
      { key: "split", label: "Photo and story" },
      { key: "statement", label: "Big statement" },
    ],
    steps: [
      { key: "cards", label: "Cards side by side" },
      { key: "list", label: "Numbered list" },
    ],
    reviews: [
      { key: "cards", label: "Three cards" },
      { key: "spotlight", label: "One big review, others smaller" },
    ],
    faq: [
      { key: "list", label: "Heading beside the questions" },
      { key: "stacked", label: "Centered, one under another" },
    ],
    stats: [
      { key: "strip", label: "Small cards" },
      { key: "big", label: "Big numbers" },
    ],
    gallery: [
      { key: "grid", label: "Even grid" },
      { key: "mosaic", label: "First photo big" },
    ],
    cta: [
      { key: "band", label: "Coloured band" },
      { key: "centered", label: "Centered card" },
    ],
  },
};

/** Looks every design can use, after its own. */
const SHARED_LOOKS: Record<string, { key: string; label: string }[]> = {
  give: [{ key: "accounts", label: "Account cards" }, { key: "photo", label: "Photo beside" }, { key: "band", label: "Colour band" }],
  map: [{ key: "card", label: "Details over the map" }, { key: "split", label: "Details beside the map" }, { key: "big", label: "Large address" }],
  booking: [{ key: "centred", label: "Centred" }, { key: "photo", label: "Photo beside" }, { key: "choose", label: "Tap a service" }, { key: "viewing", label: "Pick a viewing day and time" }],
  listings: [{ key: "homes", label: "Homes with the cost to move in" }, { key: "movein", label: "What you pay on day one" }],
  services: [{ key: "areas", label: "Areas you cover" }],
  about: [{ key: "agent", label: "Meet the agent" }],
  cta: [{ key: "landlord", label: "Band for landlords" }],
  form: [{ key: "centred", label: "Centred" }, { key: "bar", label: "Slim bar with a button" }],
  logos: [{ key: "strip", label: "A title with a line of logos" }, { key: "moving", label: "Moving logos" }, { key: "beside", label: "Title beside the logos" }],
  products: [{ key: "feature", label: "One large, four beside" }],
  categories: [{ key: "rows", label: "List with pictures" }],
  promos: [{ key: "stack", label: "One large, two stacked" }],
  text: [{ key: "columns", label: "Title beside the words" }],
  rsvp: [{ key: "countdown", label: "Countdown to the next one" }, { key: "stacked", label: "Stacked cards with a photo" }, { key: "slide", label: "A row that slides sideways" }],
  pricing: [{ key: "photo", label: "Photo beside the prices" }, { key: "open", label: "Tap to open" }],
  stats: [{ key: "beside", label: "Title beside the numbers" }, { key: "band", label: "Colour band" }],
  menu: [{ key: "thumbs", label: "Rows with pictures" }, { key: "tabs", label: "Tabs for each group" }],
};

export const variantsFor = (type: string, template?: string) => {
  const own = (template && TEMPLATE_VARIANTS[template]?.[type]) || SECTION_VARIANTS[type] || [type === "booking" && HEARTH_FAMILY.includes(template ?? "") ? { key: "prayer", label: "Prayer request form" } : { key: "default", label: "Standard" }];
  const borrowed = (BORROWED[type] ?? []).filter((b) => b.to.includes(template ?? "")).map(({ key, label }) => ({ key, label }));
  const more = template && RETIRED_DESIGNS.includes(template) ? [] : [...(SHARED_LOOKS[type] ?? []), ...borrowed].filter((m) => !own.some((o) => o.key === m.key));
  return more.length ? [...own, ...more] : own;
};

/** What a new section starts with, so its words can be edited straight away. */
/** Words a new section starts with in Hearth, where a church needs different ones from a shop. */
const HEARTH_NEW_CONTENT: Record<string, Record<string, unknown>> = {
  services: { items: [{ label: "Sunday", value: "9:00 AM" }] },
  hours: { title: "Service times", intro: "Come and worship with us.", photo: "", items: [{ day: "Sunday", time: "9:00 AM", note: "" }] },
  books: { title: "Sermon books", intro: "Messages you can read, keep and share.", items: [{ title: "Book title", series: "", text: "What the book is about.", photo: "", price: "Free", pages: "", readUrl: "", pdfUrl: "", buyUrl: "" }] },
  albums: { title: "Photos", intro: "Moments from our services and events." },
  ministries: { title: "Get involved", intro: "There is a place for you to serve.", items: [{ name: "Team name", text: "One line about it.", photo: "" }] },
  give: { title: "Give to what God is doing here", text: "Thank you for giving.", primaryLabel: "Give now", giveLink: "", items: [] },
  cta: { eyebrow: "Join us", title: "Your seat is waiting this Sunday.", text: "Come as you are. We would love to meet you.", buttonLabel: "Plan your visit" },
  social: { title: "Follow along", intro: "See what is happening between Sundays." },
  signup: { title: "Stay in the loop", intro: "Sunday times, events and encouragement, straight to your inbox.", buttonLabel: "Sign up", thanks: "Thank you. You are on the list.", note: "We only use your email to share church news." },
};

/** What a new section starts with in Haven. */
const HAVEN_NEW_CONTENT: Record<string, Record<string, unknown>> = {
  hero: { headline: "Houses in [your town], with the full cost on the door.", intro: "", photo: "" },
  listings: { title: "Homes to rent", intro: "", buttonLabel: "", items: [{ name: "[2 bedroom flat]", place: "[Area]", price: "₦ [rent] a year", status: "For rent", agency: "₦ [amount]", agreement: "₦ [amount]", caution: "₦ [amount]", service: "₦ [amount]", details: "", photo: "" }] },
  booking: { title: "See it before you pay.", buttonLabel: "Ask", times: "10:00 am, 1:00 pm, 4:00 pm", thanks: "Thank you. We will call you to confirm the time.", note: "", items: [{ title: "Pick a day.", text: "Choose a day and a time that suit you." }, { title: "Visit the house.", text: "Check the water, the light and the road." }, { title: "Pay and collect keys.", text: "Only after you have seen it and agreed." }] },
  services: { title: "Where we work", intro: "", items: [{ name: "[Area you cover]", text: "", link: "" }] },
  about: { title: "Meet [your name]", text: "", quote: "", quoteBy: "", photo: "" },
  cta: { title: "Have a house to let or sell?", text: "Send the area, a few photos and your price.", buttonLabel: "List your property" },
};

/** The words a new section starts with in this design. */
/** What a new section starts with in Orbit, whose sections ask for their own things. */
const ORBIT_NEW_CONTENT: Record<string, Record<string, unknown>> = {
  hero: { headline: "Your headline", intro: "A line about what you do.", primaryLabel: "Start a project", secondaryLabel: "See what we do", photos: [] },
  services: { title: "What we do", intro: "", items: [{ name: "Name", title: "Big\ntitle", text: "A line about it.", photo: "", link: "" }] },
  about: { title: "The team you can rely on", intro: "", heading: "A short heading", text: "A few words about it.", buttonLabel: "See what we do", photo: "" },
  text: { text: "Write one strong sentence about what you do." },
  cta: { title: "Have a project in mind?", text: "", buttonLabel: "Contact us" },
  steps: { title: "How we work", intro: "", items: [{ title: "First step", text: "What happens here.", points: "One point\nAnother point", photo: "" }] },
  contact: { title: "Get in touch", text: "Tell us what you want to build.", buttonLabel: "Send message", thanks: "Thank you. We will get back to you soon.", photo: "" },
  signup: { title: "Get our news by email", buttonLabel: "Subscribe", thanks: "Thank you. You are on the list.", note: "" },
  logos: { title: "Top organisations and products", items: [{ name: "", photo: "" }, { name: "", photo: "" }, { name: "", photo: "" }, { name: "", photo: "" }] },
};

export function newContentFor(type: string, template: string | undefined): Record<string, unknown> | undefined {
  if (template === "dwell" && HAVEN_NEW_CONTENT[type]) return HAVEN_NEW_CONTENT[type];
  if (template === "lens" && type === "booking") return { title: "Pick your date", intro: "Choose a free day and send your request.", buttonLabel: "Send request", thanks: "Thank you. We will reply shortly to confirm your date.", note: "No payment needed to ask.", items: [] };
  if (template === "orbit" && ORBIT_NEW_CONTENT[type]) return ORBIT_NEW_CONTENT[type];
  return (template && HEARTH_FAMILY.includes(template) ? HEARTH_NEW_CONTENT[type] : undefined) ?? NEW_SECTION_CONTENT[type];
}

export const NEW_SECTION_CONTENT: Record<string, Record<string, unknown>> = {
  rsvp: { title: "Coming up", intro: "", buttonLabel: "Register" },
  form: { title: "Fill our form", intro: "It takes less than a minute.", buttonLabel: "Fill the form" },
  products: { title: "Shop", intro: "Take a look at what we have." },
  gallery: { title: "Gallery", intro: "" },
  faq: { title: "Questions", items: [{ q: "Your question", a: "Your answer" }] },
  text: { text: "Write something here." },
  reviews: { title: "Happy customers", items: [{ name: "Customer name", text: "What they said about you.", role: "City" }] },
  stats: { items: [{ value: "Short heading", label: "A few words more" }] },
  menu: { title: "The menu", intro: "", orderLabel: "Order", items: [{ group: "Mains", name: "Dish name", text: "What is in it.", price: "₦3,000", photo: "" }] },
  pricing: { title: "What we do", intro: "", items: [{ name: "Service name", text: "What is included.", price: "₦5,000" }] },
  team: { title: "Meet the team", intro: "", items: [{ name: "Name", role: "What they do", text: "One friendly line about them.", photo: "" }] },
  booking: { title: "Book or ask us anything", intro: "Fill this in and we will call you soon.", buttonLabel: "Send", thanks: "Thank you! We will call you soon.", services: "Service one\nService two" },
  cta: { title: "Ready to order?", text: "", buttonLabel: "Shop now" },
  categories: { title: "Shop by category", intro: "", items: [{ name: "Category name", text: "A short line, like 120+ items", photo: "" }] },
  promos: { items: [{ title: "Up to 40% off", text: "On selected items this week.", label: "Shop now", link: "", photo: "" }, { title: "New arrivals", text: "Fresh stock just landed.", label: "See what is new", link: "", photo: "" }] },
  sale: { title: "Flash sale!", endsAt: "", buttonLabel: "Shop the sale", filter: { by: "picked", categories: [], picked: [] } },
  logos: { title: "Brands we sell", items: [{ name: "Brand name", photo: "" }] },
  albums: { title: "Photos", intro: "" },
  books: { title: "Books", intro: "", items: [{ title: "Book title", series: "", text: "What the book is about.", photo: "", price: "Free", pages: "", readUrl: "", pdfUrl: "", buyUrl: "" }] },
  services: { title: "Our services", intro: "", items: [{ name: "Service name", text: "What you do for people.", price: "", photo: "" }] },
  events: { title: "Upcoming events", intro: "", items: [{ name: "Event name", day: "12", month: "DEC", time: "10:00 AM", place: "Where it holds", photo: "" }] },
  give: { title: "Support what we do", text: "Your support keeps the work going.", primaryLabel: "Give now", giveLink: "", items: [] },
  map: { title: "Find us", intro: "" },
  news: { title: "News", intro: "", items: [{ title: "", date: "", tag: "", summary: "", body: "", photo: "" }] },
  projects: { title: "Our work", intro: "", items: [{ name: "", kind: "", year: "", client: "", summary: "", body: "", website: "", photo: "" }] },
  policy: { title: "Privacy policy", updated: "", intro: "", items: [{ heading: "What we collect", text: "" }, { heading: "How we use it", text: "" }, { heading: "Contact us", text: "" }] },
  listings: { title: "Available now", intro: "", items: [{ name: "", price: "", place: "", status: "For sale", details: "", body: "", photo: "" }] },
  timeline: { title: "Our story", intro: "", items: [{ year: "", title: "", text: "", photo: "" }] },
  beforeafter: { title: "Before and after", intro: "", items: [{ name: "", text: "", before: "", after: "" }] },
  audio: { title: "Listen", intro: "", items: [{ title: "", date: "", length: "", summary: "", audio: "", photo: "" }] },
  downloads: { title: "Downloads", intro: "", items: [{ file: "", name: "", note: "", group: "", size: "" }] },
  countdown: { title: "Coming soon", intro: "", endsAt: "", doneWords: "", primaryLabel: "", primaryLink: "", photo: "" },
  announcement: { title: "Notice", hideAt: "", items: [{ text: "", linkWords: "", link: "" }] },
  careers: { title: "Work with us", intro: "", noneWords: "", photo: "", items: [{ title: "", type: "", place: "", pay: "", closes: "", summary: "", body: "", link: "" }] },
  video: { title: "Watch", intro: "", liveNote: "", items: [{ title: "Video title", videoUrl: "", text: "", photo: "" }] },
  hours: { title: "Opening hours", intro: "", photo: "", items: [{ day: "Monday to Friday", time: "9:00 AM to 5:00 PM", note: "" }] },
  branches: { title: "Our branches", intro: "", items: [{ name: "Branch name", address: "", time: "", phone: "", photo: "" }] },
  social: { title: "Follow us", intro: "" },
  signup: { title: "Get our news by email", intro: "", buttonLabel: "Sign up", thanks: "Thank you. You are on the list.", note: "" },
  sermons: { title: "Messages", intro: "", items: [{ title: "Message title", speaker: "", date: "", length: "", text: "", photo: "", videoUrl: "", audioUrl: "" }] },
  ministries: { title: "Our groups", intro: "", items: [{ name: "Group name", text: "One line about it.", photo: "" }] },
};

/** Where a section shows the owner's photos. "many" is a list; otherwise one picture. */
/** `main`: the first photo is the main one, and the owner can choose which that is. */
export type PhotoSlot = { key: string; label: string; many: boolean; main?: boolean };

export function photoSlotsFor(type: string, variant: string): PhotoSlot[] {
  switch (type) {
    case "pricing":
      return variant === "photo" ? [{ key: "photo", label: "Photo beside the prices", many: false }] : [];
    case "give":
      return variant === "photo" ? [{ key: "photo", label: "Photo beside the ways to give", many: false }] : [];
    case "booking":
      return variant === "photo" ? [{ key: "photo", label: "Photo beside the form", many: false }] : [];
    case "careers":
      return variant === "photo" ? [{ key: "photo", label: "Photo beside the jobs", many: false }] : [];
    case "countdown":
      return variant === "photo" ? [{ key: "photo", label: "Photo behind the countdown", many: false }] : [];
    case "hours":
      return variant === "photo" ? [{ key: "photo", label: "Photo beside the times", many: false }] : [];
    case "hero":
      if (variant === "finder") return [{ key: "photo", label: "A wide photo of a house you let", many: false }];
      if (variant === "onehome") return [{ key: "photo", label: "Photo (leave empty to use your newest home’s)", many: false }];
      if (variant === "agent") return [{ key: "photo", label: "Your picture (a wide one is best)", many: false }];
      if (variant === "camera") return [{ key: "photos", label: "Your photos (three show at a time, and the shutter button brings the next)", many: true }];
      if (variant === "justme") return [{ key: "photo", label: "Your picture (a wide one fills the space; an upright one stays whole)", many: false }];
      if (variant === "onephoto") return [{ key: "photo", label: "The photo beside your words", many: false }];
      if (variant === "you") return [{ key: "photo", label: "Your picture (a wide one fills the space; an upright one stays whole)", many: false }];
      if (variant === "beside") return [{ key: "photo", label: "The photo beside your words", many: false }];
      if (variant.startsWith("or-")) return [{ key: "photos", label: variant === "or-row" ? "Photos in the row (up to five show)" : variant === "or-wall" ? "Photos for the wall (up to nine show)" : "Photos (the main one shows)", many: true, main: true }];
      return variant === "tilted"
        ? [{ key: "photos", label: "Two photos (the first is the larger one)", many: true }]
        : variant === "slides"
        ? [{ key: "photos", label: "Photos (with more than one they slide, and the main one shows first)", many: true, main: true }]
        : variant === "strip"
        ? [{ key: "photos", label: "Four photos in a row (the first four show)", many: true }]
        : variant === "author"
        ? [{ key: "photo", label: "Your photo (your main book sits on it)", many: false }]
        : variant === "message"
        ? [{ key: "photo", label: "Photo behind the latest message (leave empty to use the message's own picture)", many: false }]
        : variant === "night"
        ? [{ key: "photo", label: "Photo behind the welcome (optional, it sits under a dark shade)", many: false }]
        : variant === "photo-pill"
        ? [{ key: "photo", label: "Photo in the headline", many: false }, { key: "photos", label: "Sliding photos", many: true }]
        : variant === "reel"
          ? [{ key: "photos", label: "Your photos (three show at a time, and the shutter button brings the next)", many: true }]
          : variant === "arches"
            ? [{ key: "photos", label: "Three photos (the second one is the tallest)", many: true }]
            : variant === "slider" || variant === "showcase" || variant === "duo" || variant === "grid" || variant === "ritual" || variant === "basket" || variant === "aisles" || variant === "board" || variant === "combos" || variant === "craving" || variant === "promise"
            ? []
            : variant === "rooms" || variant === "centered"
            ? [{ key: "photos", label: "Photos (the first three show, the main one is in the middle)", many: true, main: true }]
            : variant === "banner"
              ? [{ key: "photos", label: "Photos (with more than one they slide, and the main one shows first)", many: true, main: true }]
              : [{ key: "photo", label: "Big photo", many: false }];
    case "form":
      return variant === "photo" ? [{ key: "photo", label: "Photo behind the words (leave empty to use the form's own picture)", many: false }] : [];
    case "contact":
      return variant === "card" ? [{ key: "photo", label: "Photo beside the form", many: false }] : [];
    case "about":
      return variant === "agent" ? [{ key: "photo", label: "Your picture", many: false }] : variant === "intro" ? [{ key: "photo", label: "Wide photo under the words", many: false }] : variant === "feature" ? [{ key: "photo", label: "Photo on the card", many: false }] : variant === "card" ? [{ key: "photo", label: "Your photo, shown round", many: false }] : variant === "book" ? [{ key: "photo", label: "Large photo of you, beside your words", many: false }] : variant === "marquee" ? [{ key: "photo", label: "Tall photo beside the statement", many: false }] : variant === "photoquote" ? [{ key: "photo", label: "Photo behind the words", many: false }] : variant === "quote" ? [{ key: "photo", label: "Photo beside the quote", many: false }] : variant === "split" ? [{ key: "photo", label: "Photo beside the story", many: false }] : variant === "welcome" ? [{ key: "photo", label: "Pastor's photo", many: false }] : variant === "portrait" ? [{ key: "photo", label: "Your portrait", many: false }] : [];
    case "sermons":
      return variant === "photo-player" ? [{ key: "photo", label: "Picture on the big player", many: false }] : variant === "latest" ? [{ key: "photo", label: "Photo on the latest sermon card (leave empty to use the message's own picture)", many: false }] : [];
    case "ministries":
      return [{ key: "photo", label: "Group photo", many: false }];
    case "gallery":
      return variant === "work" || variant === "strip" ? [] : [{ key: "photos", label: "Photos", many: true }];
    case "cta":
      return variant === "split" || variant === "photo" ? [{ key: "photo", label: variant === "photo" ? "Photo behind the words" : "Photo beside the words", many: false }] : [];
    case "sale":
      return [{ key: "photo", label: "Picture beside the sale", many: false }];
    default:
      return [];
  }
}

export const MAX_SECTION_PHOTOS = 8;

/** The rows inside a section (events, messages, questions…) and the boxes each row has. */
export type ListField = { key: string; label: string; long?: boolean; /** A bigger box, for a whole story. */ tall?: boolean; photo?: boolean; icon?: boolean; /** Pick one of the owner's albums (or paste a link). */ album?: boolean; /** Pick one of the owner's recordings (or upload one, or paste a link). */ audio?: boolean; /** Upload a PDF (or paste a link). */ file?: boolean; /** What a link does when nothing is chosen. */ usual?: string };
export type ListKind = { noun: string; fields: ListField[] };

/** Designs whose steps and numbers can carry an icon. */
const ICON_DESIGNS = ["orbit", "hearth", "cornerstone", "lumen", "beacon", "shelf", "studio", "salon", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow"];

/** Rows only some designs have: Grace's values, group photos and giving cards; Shiloh's weekly programs and sermon series; Volt's sliding words and work photos. */
const DESIGN_LISTS: Record<string, Record<string, ListKind>> = {
  orbit: {
    "hero:slides": { noun: "slide name", fields: [{ key: "label", label: "Name under the bar, like Design (one for each photo, in order)" }] },
    "services:titled": {
      noun: "card",
      fields: [
        { key: "name", label: "Small name above the title" },
        { key: "title", label: "Big title (a new line breaks it)", long: true },
        { key: "text", label: "A line or two", long: true },
        { key: "photo", label: "Photo", photo: true },
        { key: "link", label: "Where the card goes (like /contact, or a web address)" },
      ],
    },
    "services:showcase": {
      noun: "piece of work",
      fields: [
        { key: "name", label: "Name" },
        { key: "text", label: "A line or two about it", long: true },
        { key: "photo", label: "Large photo", photo: true },
        { key: "shot", label: "Second picture laid over it, like a screenshot", photo: true },
        { key: "link", label: "Where it goes (like /contact, or a web address)" },
      ],
    },
    "logos:strip": {
      noun: "logo",
      fields: [
        { key: "name", label: "Name (shows when there is no logo)" },
        { key: "photo", label: "Logo, best as a PNG with no background", photo: true },
      ],
    },
    "cta:photo": {
      noun: "logo",
      fields: [
        { key: "name", label: "Name (shows when there is no logo)" },
        { key: "photo", label: "Logo, a PNG with no background (it is shown in white)", photo: true },
      ],
    },
    "steps:photos": {
      noun: "step",
      fields: [
        { key: "title", label: "Title" },
        { key: "text", label: "What happens", long: true },
        { key: "points", label: "Short points under the words (one per line)", long: true },
        { key: "photo", label: "Photo", photo: true },
      ],
    },
    "about:screens": {
      noun: "screenshot",
      fields: [
        { key: "title", label: "Title" },
        { key: "text", label: "Words", long: true },
        { key: "photo", label: "Screenshot", photo: true },
        { key: "label", label: "Link words, like Ask us about it" },
        { key: "link", label: "Where the link goes (like /contact, or a web address)" },
      ],
    },
    "about:rows": {
      noun: "row",
      fields: [
        { key: "title", label: "Title" },
        { key: "text", label: "Words", long: true },
        { key: "photo", label: "Photo", photo: true },
        { key: "label", label: "Link words, like Read more" },
        { key: "link", label: "Where the link goes (like /contact, or a web address)" },
        { key: "pull", label: "Your own line in a box underneath (leave empty to hide it)", long: true },
      ],
    },
  },
  lens: {
    text: { noun: "word", fields: [{ key: "word", label: "Word, like Weddings" }] },
    about: { noun: "number", fields: [{ key: "value", label: "Number, like 12" }, { key: "label", label: "What it counts, like years behind the lens" }] },
    gallery: { noun: "photo", fields: [{ key: "title", label: "Title" }, { key: "category", label: "Kind of shoot, like Weddings" }, { key: "photo", label: "Photo", photo: true }] },
    pricing: { noun: "package", fields: [{ key: "name", label: "Name, like Weddings or Essential" }, { key: "price", label: "Price, like From ₦150,000" }, { key: "text", label: "One line (list) or what is included, one per line (cards)", long: true }, { key: "photo", label: "Hover photo (list only)", photo: true }] },
    booking: { noun: "date", fields: [{ key: "name", label: "Date, like 16 Jan 2027" }, { key: "text", label: "Booked (or Open)" }] },
  },
  aura: {
    hero: { noun: "problem", fields: [{ key: "name", label: "Short name, like Not working" }, { key: "text", label: "What you tell them", long: true }] },
    about: { noun: "number", fields: [{ key: "value", label: "Number, like 9" }, { key: "label", label: "What it counts, like years in business" }] },
    gallery: { noun: "job", fields: [{ key: "title", label: "What you did" }, { key: "place", label: "Where" }, { key: "photo", label: "Photo", photo: true }] },
  },
  home: {
    "hero:grid": { noun: "tile", fields: [{ key: "title", label: "Room name, like Living room" }, { key: "link", label: "Where it goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this tile", photo: true }] },
  },
  fashion: {
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New season" }, { key: "title", label: "Big words, like Dress the week well." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop new in" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
    "hero:duo": { noun: "panel", fields: [{ key: "title", label: "Panel name, like Women" }, { key: "label", label: "Button words, like Shop women" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where it goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this panel", photo: true }] },
  },
  hush: {
    "hero:combos": { noun: "deal", fields: [{ key: "title", label: "Deal name, like Lunch box" }, { key: "text", label: "What is in it", long: true }, { key: "price", label: "Price, like ₦4,500" }, { key: "link", label: "Where it goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this deal", photo: true }] },
    "hero:craving": { noun: "craving", fields: [{ key: "title", label: "Name, like Rice" }, { key: "link", label: "Where it goes (leave empty for that category)" }] },
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New season" }, { key: "title", label: "Big words, like Dress the week well." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop new in" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
  },
  bakery: {
    "hero:occasions": { noun: "occasion", fields: [{ key: "title", label: "Occasion, like Birthday" }, { key: "link", label: "Where it goes (leave empty for your shop)" }] },
    "hero:fresh": { noun: "promise", fields: [{ key: "title", label: "Promise, like Delivered by noon" }] },
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New season" }, { key: "title", label: "Big words, like Dress the week well." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop new in" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
  },
  market: {
    "hero:aisles": { noun: "aisle", fields: [{ key: "title", label: "Aisle name, like Vegetables" }, { key: "link", label: "Where it goes (leave empty for that category)" }] },
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like Picked this morning" }, { key: "title", label: "Big words, like Fresh from the farm." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop now" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
  },
  glow: {
    "hero:spotlight": { noun: "promise", fields: [{ key: "title", label: "Promise, like Delivery nationwide" }] },
    "hero:collection": { noun: "card", fields: [{ key: "title", label: "Card name, like Cleansers" }, { key: "link", label: "Where it goes (leave empty for that category)" }, { key: "photo", label: "Photo for this card", photo: true }] },
    "hero:ritual": { noun: "step", fields: [{ key: "title", label: "Step, like Cleanse" }, { key: "link", label: "Where it goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this step", photo: true }] },
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New in" }, { key: "title", label: "Big words, like Meet the new serum." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop now" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
  },
  swift: {
    "hero:card": { noun: "step", fields: [{ key: "title", label: "Step, like We cook" }] },
    "hero:promise": { noun: "fact", fields: [{ key: "title", label: "Fact, like Delivery fee" }, { key: "text", label: "Its value, like From ₦500" }] },
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New season" }, { key: "title", label: "Big words, like Dress the week well." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop new in" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
  },
  mall: {
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New arrival" }, { key: "title", label: "Big words, like Fresh deals every week." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop now" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
    "hero:tiles": { noun: "tile", fields: [{ key: "tag", label: "Small tag, like New in" }, { key: "title", label: "Big words, like Fresh arrivals" }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like See all" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }] },
  },
  tech: {
    "hero:slider": { noun: "slide", fields: [{ key: "tag", label: "Small tag, like New arrival" }, { key: "title", label: "Big words, like iPhone 15 is here." }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop phones" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo for this slide", photo: true }] },
  },
  hearth: {
    books: { noun: "book", fields: [{ key: "title", label: "Book title" }, { key: "series", label: "Series, like Prayer" }, { key: "text", label: "What the book is about", long: true }, { key: "photo", label: "Cover picture (we make one if you leave this)", photo: true }, { key: "price", label: "Price, like ₦2,000 (write Free for a free book)" }, { key: "pages", label: "Size, like 64 pages" }, { key: "readUrl", label: "Link to read it online" }, { key: "pdfUrl", label: "Link to the PDF (free books)" }, { key: "buyUrl", label: "Link to buy it (priced books)" }] },
    ministries: { noun: "team", fields: [{ key: "name", label: "Team name" }, { key: "text", label: "One line about it", long: true }, { key: "photo", label: "Photo", photo: true }] },
    events: { noun: "event", fields: [{ key: "name", label: "Event name" }, { key: "day", label: "Day, like 14" }, { key: "month", label: "Month, like NOV" }, { key: "time", label: "Time" }, { key: "place", label: "Place" }, { key: "text", label: "A few words about it", long: true }, { key: "photo", label: "Photo", photo: true }, { key: "photosUrl", label: "Photos of this event", album: true }] },
    sermons: { noun: "message", fields: [{ key: "title", label: "Title" }, { key: "speaker", label: "Speaker" }, { key: "date", label: "Date" }, { key: "length", label: "Length, like 48 min" }, { key: "text", label: "A few words about it (shown on the first message)", long: true }, { key: "photo", label: "Thumbnail (a YouTube video shows its own picture when you leave this empty)", photo: true }, { key: "videoUrl", label: "Video link (YouTube plays on the page)" }, { key: "audioUrl", label: "Audio link (plays on the page)", audio: true }] },
    give: { noun: "gift", fields: [{ key: "title", label: "Kind of gift, like Tithe" }, { key: "text", label: "One line", long: true }] },
    reviews: { noun: "story", fields: [{ key: "name", label: "Name" }, { key: "text", label: "Their testimony", long: true }, { key: "role", label: "Where they are from" }, { key: "photo", label: "Their photo (optional)", photo: true }] },
  },
  volt: {
    text: { noun: "word", fields: [{ key: "word", label: "Word or short phrase" }] },
    gallery: { noun: "job", fields: [{ key: "title", label: "What you did" }, { key: "place", label: "Where" }, { key: "photo", label: "Photo", photo: true }] },
  },
};

/** What a business offers, one card each. */
const OFFERED: ListKind = { noun: "service", fields: [{ key: "name", label: "Service" }, { key: "text", label: "What it is", long: true }, { key: "price", label: "Price, if you show one" }, { key: "photo", label: "Photo", photo: true }] };

/** A house agent's homes. The move-in total is shown once the price and all four fees are written. */
const HOMES: ListKind = { noun: "home", fields: [{ key: "name", label: "Name, like 2 bedroom flat" }, { key: "place", label: "Area, like Alagbaka" }, { key: "price", label: "Price, like ₦250,000 a year" }, { key: "status", label: "For rent, For sale, Short let or Taken" }, { key: "agency", label: "Agency fee (write 0 if there is none)" }, { key: "agreement", label: "Agreement fee (write 0 if there is none)" }, { key: "caution", label: "Caution deposit (write 0 if there is none)" }, { key: "service", label: "Service charge (write 0 if there is none)" }, { key: "details", label: "Details, separated by commas, like 2 bed, prepaid meter" }, { key: "photo", label: "Photo", photo: true }] };

/** Where an account can be written, for giving. */
const ACCOUNT: ListField[] = [{ key: "bank", label: "Bank (optional)" }, { key: "number", label: "Account number (optional)" }, { key: "holder", label: "Account name (optional)" }];

export function listFor(type: string, template?: string, variant?: string): ListKind | null {
  const kind = kindFor(type, template, variant);
  if (type !== "give" || !kind || (template && RETIRED_DESIGNS.includes(template))) return kind;
  return { ...kind, fields: [...kind.fields, ...ACCOUNT] };
}

function kindFor(type: string, template?: string, variant?: string): ListKind | null {
  if (type === "listings" && (variant === "homes" || variant === "movein")) return HOMES;
  if (type === "services" && variant === "areas") return { noun: "area", fields: [{ key: "name", label: "Area, like Alagbaka" }, { key: "text", label: "A line about it (optional)" }, { key: "link", label: "Where it goes (leave empty for the homes there)" }] };
  if (type === "booking" && variant === "viewing") return { noun: "step", fields: [{ key: "title", label: "Step, like Pick a day" }, { key: "text", label: "What happens", long: true }] };
  // The calendar look keeps the taken days in its rows, on every design.
  if (type === "booking" && variant === "calendar") return DESIGN_LISTS.lens.booking;
  if (type === "services" && (variant === "titled" || variant === "showcase") && template && HEARTH_FAMILY.includes(template)) {
    return { noun: "card", fields: [{ key: "label", label: "Title" }, { key: "value", label: "A line about it", long: true }, { key: "price", label: "Price (optional)" }, { key: "photo", label: "Photo", photo: true }] };
  }
  // A row list can belong to one look of a section only, written "type:look" (the slides of a slider hero).
  if (type === "services" && variant === "offer") return OFFERED;
  const own = template ? (variant ? DESIGN_LISTS[template]?.[`${type}:${variant}`] : undefined) ?? DESIGN_LISTS[template]?.[type] : undefined;
  if (own) return own;
  if (type === "services" && template && template !== "orbit" && !HEARTH_FAMILY.includes(template) && !RETIRED_DESIGNS.includes(template)) return OFFERED;
  // Church lists work on every design.
  if (type === "ministries") return DESIGN_LISTS.hearth.ministries;
  if (type === "sermons") return DESIGN_LISTS.hearth.sermons;
  const kind = baseListFor(type);
  if (kind && !(template && ICON_DESIGNS.includes(template))) return { ...kind, fields: kind.fields.filter((f) => !f.icon) };
  return kind;
}

function baseListFor(type: string): ListKind | null {
  switch (type) {
    case "announcement":
      return { noun: "message", fields: [{ key: "text", label: "The announcement", long: true }, { key: "linkWords", label: "Words on the link (optional), like See our hours" }, { key: "link", label: "Where the link goes", usual: "no link" }] };
    case "careers":
      return { noun: "job", fields: [{ key: "title", label: "Job title" }, { key: "type", label: "Type, like Full time" }, { key: "place", label: "Where the work is" }, { key: "pay", label: "Pay (optional)" }, { key: "closes", label: "Closing date, like 31 Jan 2027 (optional)" }, { key: "summary", label: "A line about the job", long: true }, { key: "body", label: "Duties and needs, for the Click to open look (start a line with - for a list)", tall: true }, { key: "link", label: "Where Apply goes", usual: "WhatsApp or chat" }] };
    case "audio":
      return { noun: "episode", fields: [{ key: "title", label: "Title" }, { key: "date", label: "Date, like 20 Dec 2026" }, { key: "length", label: "How long, like 32 min" }, { key: "summary", label: "A line about it (optional)", long: true }, { key: "audio", label: "The recording", audio: true }, { key: "photo", label: "Photo", photo: true }] };
    case "downloads":
      return { noun: "file", fields: [{ key: "file", label: "The file (a PDF, or a link)", file: true }, { key: "name", label: "Name, like Price list 2027" }, { key: "note", label: "A line about it (optional)" }, { key: "group", label: "Heading it belongs under (optional)" }, { key: "size", label: "Size, like 420 KB (optional)" }] };
    case "listings":
      return { noun: "listing", fields: [{ key: "name", label: "What it is, like 2-bedroom flat" }, { key: "price", label: "Price, like ₦650,000 a year" }, { key: "place", label: "Where it is" }, { key: "status", label: "Status, like For rent or Sold" }, { key: "details", label: "Key details, with commas between them" }, { key: "body", label: "More about it (optional)", long: true, tall: true }, { key: "photo", label: "Photo", photo: true }] };
    case "timeline":
      return { noun: "moment", fields: [{ key: "year", label: "Year" }, { key: "title", label: "What happened" }, { key: "text", label: "A few words (optional)", long: true }, { key: "photo", label: "Photo", photo: true }] };
    case "beforeafter":
      return { noun: "example", fields: [{ key: "name", label: "What it was (optional)" }, { key: "text", label: "A few words (optional)", long: true }, { key: "before", label: "Before photo", photo: true }, { key: "after", label: "After photo", photo: true }] };
    case "news":
      return { noun: "post", fields: [{ key: "title", label: "Title" }, { key: "date", label: "Date, like 20 Dec 2026" }, { key: "tag", label: "Label, like Outreach (optional)" }, { key: "summary", label: "Short summary (optional)", long: true }, { key: "body", label: "The full story", long: true, tall: true }, { key: "photo", label: "Photo", photo: true }] };
    case "projects":
      return { noun: "project", fields: [{ key: "name", label: "Project name" }, { key: "kind", label: "Kind of work, like Websites" }, { key: "year", label: "Year" }, { key: "client", label: "Who it was for (optional)" }, { key: "summary", label: "Short summary", long: true }, { key: "body", label: "The full story (optional)", long: true, tall: true }, { key: "website", label: "Web address (optional)" }, { key: "photo", label: "Photo", photo: true }] };
    case "policy":
      return { noun: "point", fields: [{ key: "heading", label: "Heading" }, { key: "text", label: "What you want to say", long: true, tall: true }] };
    case "video":
      return { noun: "video", fields: [{ key: "title", label: "Video title" }, { key: "videoUrl", label: "Video link (a YouTube video plays on your page)" }, { key: "text", label: "A line about it", long: true }, { key: "photo", label: "Cover picture (leave empty to use YouTube\u2019s)", photo: true }] };
    case "hours":
      return { noun: "time", fields: [{ key: "day", label: "Day, like Monday to Friday" }, { key: "time", label: "Time, like 9:00 AM to 5:00 PM" }, { key: "note", label: "Short note (optional)" }] };
    case "branches":
      return { noun: "location", fields: [{ key: "name", label: "Name of the branch" }, { key: "address", label: "Address" }, { key: "time", label: "Opening times" }, { key: "phone", label: "Phone number" }, { key: "photo", label: "Photo", photo: true }] };
    case "give":
      return { noun: "way", fields: [{ key: "title", label: "Way to give, like Monthly support" }, { key: "text", label: "A line or your account details", long: true }] };
    case "books":
      return { noun: "book", fields: [{ key: "title", label: "Book title" }, { key: "series", label: "Series" }, { key: "text", label: "What the book is about", long: true }, { key: "photo", label: "Cover picture", photo: true }, { key: "price", label: "Price, like ₦2,000 (write Free for a free book)" }, { key: "pages", label: "Size, like 64 pages" }, { key: "readUrl", label: "Link to read it online" }, { key: "pdfUrl", label: "Link to the PDF (free books)" }, { key: "buyUrl", label: "Link to buy it (priced books)" }] };
    case "services":
      return { noun: "time", fields: [{ key: "label", label: "Day" }, { key: "value", label: "Time" }] };
    case "ministries":
      return { noun: "group", fields: [{ key: "name", label: "Group name" }, { key: "text", label: "About this group", long: true }] };
    case "sermons":
      return {
        noun: "message",
        fields: [
          { key: "title", label: "Title" }, { key: "speaker", label: "Speaker" }, { key: "date", label: "Date" }, { key: "length", label: "Length" },
          { key: "videoUrl", label: "Video link" }, { key: "audioUrl", label: "Audio download link", audio: true },
        ],
      };
    case "events":
      return {
        noun: "event",
        fields: [
          { key: "name", label: "Event name" }, { key: "day", label: "Day, like 12" }, { key: "month", label: "Month, like DEC" },
          { key: "time", label: "Time" }, { key: "place", label: "Place" }, { key: "photo", label: "Photo", photo: true },
        ],
      };
    case "steps":
      return { noun: "step", fields: [{ key: "icon", label: "Icon", icon: true }, { key: "title", label: "Title" }, { key: "text", label: "What it means", long: true }] };
    case "menu":
      return { noun: "dish", fields: [{ key: "group", label: "Group, like Starters or Mains" }, { key: "name", label: "Dish" }, { key: "text", label: "What is in it", long: true }, { key: "price", label: "Price, like ₦3,000" }, { key: "photo", label: "Photo", photo: true }] };
    case "pricing":
      return { noun: "service", fields: [{ key: "name", label: "Service" }, { key: "text", label: "What is included", long: true }, { key: "price", label: "Price, like ₦5,000" }] };
    case "team":
      return { noun: "person", fields: [{ key: "name", label: "Name" }, { key: "role", label: "What they do" }, { key: "text", label: "A line about them", long: true }, { key: "photo", label: "Photo", photo: true }] };
    case "stats":
      return { noun: "point", fields: [{ key: "icon", label: "Icon", icon: true }, { key: "value", label: "Short heading" }, { key: "label", label: "A few words more" }] };
    case "reviews":
      return { noun: "review", fields: [{ key: "name", label: "Customer name" }, { key: "text", label: "What they said", long: true }, { key: "role", label: "Where they are from" }] };
    case "faq":
      return { noun: "question", fields: [{ key: "q", label: "Question" }, { key: "a", label: "Answer", long: true }] };
    case "categories":
      return { noun: "category", fields: [{ key: "name", label: "Category name (use the same word as on your products)" }, { key: "text", label: "A short line, like 120+ items" }, { key: "photo", label: "Photo", photo: true }] };
    case "promos":
      return { noun: "banner", fields: [{ key: "title", label: "Big words, like Up to 40% off" }, { key: "text", label: "A line under it", long: true }, { key: "label", label: "Button words, like Shop now" }, { key: "btnIcon", label: "Icon before the words", icon: true }, { key: "link", label: "Where the button goes (leave empty for your shop)" }, { key: "photo", label: "Photo", photo: true }] };
    case "logos":
      return { noun: "brand", fields: [{ key: "name", label: "Brand name" }, { key: "photo", label: "Logo", photo: true }] };
    default:
      return null;
  }
}

export const MAX_LIST_ITEMS = 30;

/** Moving parts the owner can switch off. Each applies to the sections that have it. */
export const MOVING_PARTS: { key: string; label: string; hint: string; when?: (type: string, variant: string, template: string) => boolean }[] = [
  { key: "slides", label: "Sliding photos", hint: "Photos or slides take turns by themselves. Off keeps the first one showing.", when: (type, variant) => type === "hero" && (variant === "banner" || variant === "slider" || variant === "slides") },
  { key: "marquee", label: "Moving strips", hint: "Logos and photos that slide by themselves." },
  { key: "animations", label: "Animations", hint: "Things rising and fading in as you scroll." },
  { key: "lookinside", label: "Look inside windows", hint: "A button on each book that opens its first page. Off hides the button.", when: (type, variant, template) => ["shelf", "hearth", "cornerstone", "lumen", "beacon"].includes(template) && type === "books" && variant === "grid" },
  { key: "rail", label: "Sideways scrolling", hint: "Rows you swipe left and right. Off shows them stacked." },
];

export const COLOUR_FIELDS: { key: string; label: string }[] = [
  { key: "accent", label: "Main colour" },
  { key: "button", label: "Buttons" },
  { key: "button_text", label: "Button text" },
  { key: "background", label: "Background" },
  { key: "text", label: "Text" },
];

export const SOCIAL_PLATFORMS: { key: string; label: string; hint: string }[] = [
  { key: "whatsapp", label: "WhatsApp", hint: "Your number, like 0803 123 4567" },
  { key: "instagram", label: "Instagram", hint: "@yourname" },
  { key: "facebook", label: "Facebook", hint: "Page name or link" },
  { key: "tiktok", label: "TikTok", hint: "@yourname" },
  { key: "youtube", label: "YouTube", hint: "@yourchannel" },
  { key: "x", label: "X", hint: "@yourname" },
  { key: "linkedin", label: "LinkedIn", hint: "Company name or link" },
  { key: "telegram", label: "Telegram", hint: "Username" },
  { key: "website", label: "Other website", hint: "https://…" },
];

/** Cornerstone has every Hearth section and row, plus its own layouts. */
{
  const h = TEMPLATE_VARIANTS.hearth;
  TEMPLATE_VARIANTS.cornerstone = {
    ...h,
    hero: [{ key: "tabs", label: "Words over a photo, with Welcome, Latest and Upcoming tabs" }, ...h.hero],
    sermons: [{ key: "stack", label: "Cards that pile up as you scroll" }, ...h.sermons],
    events: [{ key: "feature", label: "One big photo beside the events" }, ...h.events],
    faq: [...h.faq, { key: "carousel", label: "Cards that slide sideways, like What we believe" }],
  };
  DESIGN_LISTS.cornerstone = DESIGN_LISTS.hearth;
}

/** Lumen has every Hearth section and row, plus its own layouts and a few more boxes on each team. */
{
  const h = TEMPLATE_VARIANTS.hearth;
  TEMPLATE_VARIANTS.lumen = {
    ...h,
    hero: [{ key: "message", label: "The latest message in one big photo" }, ...h.hero],
    ministries: [{ key: "icons", label: "Tabs with icons and one card" }, ...h.ministries],
    events: [{ key: "float", label: "A row that slides, with arrows over its edges" }, ...h.events],
    team: [{ key: "split", label: "A big photo beside the words" }, { key: "cards", label: "A photo and words in one card" }],
    faq: [...h.faq, { key: "carousel", label: "Cards that slide sideways, like What we believe" }],
  };
  DESIGN_LISTS.lumen = {
    ...DESIGN_LISTS.hearth,
    ministries: { noun: "team", fields: [{ key: "name", label: "Team name" }, { key: "icon", label: "Icon", icon: true }, { key: "text", label: "A few words about it", long: true }, { key: "linkLabel", label: "Link words, like Find a small group" }, { key: "link", label: "Link (a web address, or leave empty for your visit page)" }, { key: "photo", label: "Photo", photo: true }] },
  };
}

/** Beacon has every Hearth section and row, plus its own layouts. */
{
  const h = TEMPLATE_VARIANTS.hearth;
  TEMPLATE_VARIANTS.beacon = {
    ...h,
    hero: [{ key: "night", label: "Dark welcome with big words and a notice card" }, ...h.hero],
    about: [{ key: "marquee", label: "Big sliding words, then the statement beside a photo" }, ...h.about],
    sermons: [{ key: "latest", label: "The latest sermon in one large photo card" }, ...h.sermons],
    ministries: [{ key: "names", label: "Two by two photo tiles with the name in the middle" }, ...h.ministries],
    team: [{ key: "split", label: "A big photo beside the words" }, { key: "cards", label: "A photo and words in one card" }],
    faq: [...h.faq, { key: "carousel", label: "Cards that slide sideways, like What we believe" }],
  };
  DESIGN_LISTS.beacon = DESIGN_LISTS.hearth;
}

/** Shelf (for authors) has every Hearth section, plus its own opening, a trust strip, book layouts, a bundle card and a signup band. */
{
  const h = TEMPLATE_VARIANTS.hearth;
  TEMPLATE_VARIANTS.shelf = {
    ...h,
    hero: [
      { key: "stack", label: "Your words beside your latest books, stacked" },
      { key: "center", label: "Your words in the middle, one large cover below" },
      { key: "author", label: "Your photo with your main book on it, beside your words" },
      { key: "spotlight", label: "A dark panel with your words and your main book" },
    ],
    services: [
      { key: "trust", label: "A strip of short promises, like Secure payment" },
      { key: "cards", label: "The same promises as small cards" },
      { key: "numbers", label: "Big numbers on a soft band: the first line is the number, the second its words" },
    ],
    books: [
      { key: "grid", label: "Best sellers in a grid, with prices" },
      { key: "showcase", label: "Four covers beside a few words" },
      ...h.books,
    ],
    about: [
      { key: "card", label: "A centred card with a round photo and a few numbers" },
      { key: "book", label: "A large photo beside your words and your latest book" },
      ...h.about,
    ],
    cta: [{ key: "bundle", label: "A card for a bundle or an offer" }, ...h.cta],
    signup: [{ key: "band", label: "A coloured band with the email box inside" }, ...h.signup],
  };
  DESIGN_LISTS.shelf = {
    ...DESIGN_LISTS.hearth,
    services: { noun: "promise", fields: [{ key: "label", label: "Short words, like Secure payment" }, { key: "value", label: "A few words under it (optional)" }] },
    "about:card": { noun: "number", fields: [{ key: "label", label: "The number, like 8,000+" }, { key: "value", label: "Its words, like Readers" }] },
    books: {
      ...DESIGN_LISTS.hearth.books,
      fields: DESIGN_LISTS.hearth.books.fields.flatMap((f) =>
        f.key === "price" ? [f, { key: "oldPrice", label: "Old price, shown crossed out (optional)" }, { key: "badge", label: "Small tag on the cover, like 10% off (optional)" }] : [f],
      ),
    },
  };
}

