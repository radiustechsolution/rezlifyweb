import { camelKeys } from "@/lib/camel";
import { API_URL } from "./laravel";

/** A published website, as visitors see it: the owner's last "Publish" and nothing newer. */
export type PublishedSection = {
  id: number;
  type: string;
  variant: string;
  content: Record<string, unknown>;
  settings: Record<string, boolean | number | string>;
};

export type PublishedPage = {
  key: string;
  slug: string;
  title: string;
  showInMenu: boolean;
  menuParent?: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sections: PublishedSection[];
};

/** A product as visitors see it. Money is in kobo. */
export type PublishedProduct = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  category?: string | null;
  featured?: boolean;
  createdAt?: string;
  price: number;
  compareAtPrice: number | null;
  unit: string;
  minQuantity: number;
  quantityStep: number;
  photos: { url: string }[];
  inStock: boolean;
  options: { id: number; name: string; kind: string; values: { id: number; label: string; swatch?: string | null }[] }[];
  variants: { id: number; valueIds: number[]; label: string; price: number; inStock?: boolean }[];
  /** Questions to answer on this item (Protein, Extras…), each answer with the price it adds. Kobo; can be negative. */
  choiceGroups?: ProductChoiceGroup[];
  /** Days of notice a made-to-order item needs, and what to call the customer's note ("Message on the cake"). */
  leadDays?: number;
  noteLabel?: string | null;
};

export type ProductChoiceGroup = {
  id: number;
  name: string;
  required: boolean;
  multiple: boolean;
  min: number;
  /** Null means no limit. */
  max: number | null;
  choices: { id: number; name: string; priceDelta: number; available: boolean; default: boolean }[];
};

/** What the owner set up for the menu. Nothing means the menu is made from the pages. */
export type NavChild = { id: string; kind: "page" | "link"; label?: string; /** The key of a page of the site. */ page?: string; /** A path of the site, a ready-made place such as rezlify:whatsapp, or a web address. */ link?: string };
export type NavItem = { id: string; kind: "page" | "link" | "button"; label?: string; page?: string; link?: string; icon?: string; style?: "filled" | "outline"; /** The drop-down under a page or link. */ children?: NavChild[] };
export type SiteNav = {
  items?: NavItem[];
  layout?: "classic" | "centered" | "split" | "floating" | "pill";
  mobile?: "strip" | "full" | "drawer" | "dropdown" | "bottom";
  /** How the bar at the top is painted. Missing means its own fill. */
  bg?: "solid" | "clear" | "tint";
  /** For a tinted bar: its colour, how solid it is (10 to 100) and whether what is behind it is blurred. */
  tint?: string;
  strength?: number;
  blur?: boolean;
  /** The colour of the words and of the button. Missing means the design's own. */
  ink?: string;
  btn?: string;
  height?: "slim" | "roomy";
  size?: "sm" | "lg";
  caps?: "on" | "off";
  edge?: "line" | "shadow";
  /** Stays at the top while the page scrolls. */
  sticky?: boolean;
  /** Runs from edge to edge of the screen instead of the width of the page. */
  wide?: boolean;
};

/** What the owner chose for the footer. Anything missing means the design's own. */
export type SiteFooter = {
  bg?: string;
  tagline?: string;
  copyright?: string;
  /** The footer style: the design's usual columns when missing. */
  layout?: "columns" | "centered" | "big";
  /** Only what is switched off is listed. */
  show?: Partial<Record<"tagline" | "menu" | "social" | "contact", boolean>>;
  links?: { label: string; url: string }[];
  /** The small "Made with Rezlify" line at the very bottom: own words and link, or hidden. */
  badge?: { hide?: boolean; text?: string; url?: string };
};

export type PublishedSite = {
  name: string;
  templateKey: string;
  mode: "light" | "dark";
  /** The film grain behind a design that has one. Empty means the design's own default. */
  grain?: "off" | "subtle" | "film" | null;
  colors: Record<string, string>;
  title: string;
  tagline: string | null;
  logoPath: string | null;
  faviconPath?: string | null;
  contact: { phone?: string; whatsapp?: string; email?: string; address?: string; hours?: string };
  social: { platform: string; url: string }[];
  footer?: SiteFooter | null;
  nav?: SiteNav | null;
  pages: PublishedPage[];
  /** Where this site's pages live. Empty for a live site; the editor's preview sets it so links stay inside the preview. */
  basePath?: string;
  /** The products, when this page needs them. */
  products?: PublishedProduct[];
  /**
   * With thousands of products only a first slice is in `products`. How many there are in all, and how many in each
   * category, so the page can say "Show more" and list categories without having every product.
   */
  productTotal?: number;
  productCategories?: { name: string; count: number }[];
  /** For a section that shows chosen categories or picked products: just those, keyed by the section's id. */
  sectionProducts?: Record<string, PublishedProduct[]>;
};

export type SiteLookup = { kind: "site"; site: PublishedSite } | { kind: "missing" } | { kind: "down" } | { kind: "paused"; title: string } | { kind: "moved"; to: string };

/** Fetches a published website by its address name. Cached for a minute, so a busy site is cheap. */
export async function getPublishedSite(name: string): Promise<SiteLookup> {
  if (!/^[a-z0-9-]{3,30}$/.test(name)) return { kind: "missing" };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/sites/${name}`, { headers: { Accept: "application/json" }, next: { revalidate: 60, tags: [`site:${name}`] } });
  } catch {
    return { kind: "down" };
  }
  if (res.status === 404) {
    // An address the website used to have says where it went.
    const gone = await res.json().catch(() => null);
    return typeof gone?.moved === "string" && /^[a-z0-9-]{3,30}$/.test(gone.moved) && gone.moved !== name ? { kind: "moved", to: gone.moved } : { kind: "missing" };
  }
  // 410: the website's time ran out and it is paused. The owner can bring it back by renewing.
  if (res.status === 410) {
    const gone = await res.json().catch(() => null);
    return { kind: "paused", title: typeof gone?.title === "string" ? gone.title : name };
  }
  if (!res.ok) return { kind: "down" };

  const body = await res.json().catch(() => null);
  if (!body?.data) return { kind: "down" };
  return { kind: "site", site: camelKeys<PublishedSite>(body.data) };
}

/** The page for the address path: "" is home, "about" is /about. */
export function findPage(site: PublishedSite, slug: string): PublishedPage | null {
  return site.pages.find((p) => p.slug === slug) ?? null;
}

/** One product by its address, or null. */
export async function getPublishedProduct(name: string, slug: string): Promise<PublishedProduct | null> {
  if (!/^[a-z0-9-]{3,30}$/.test(name) || !/^[a-z0-9-]{1,140}$/.test(slug)) return null;
  try {
    const res = await fetch(`${API_URL}/sites/${name}/products/${slug}`, { headers: { Accept: "application/json" }, next: { revalidate: 30, tags: [`site:${name}`] } });
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    return body?.data ? camelKeys<PublishedProduct>(body.data) : null;
  } catch {
    return null;
  }
}

/** One album the owner chose to show on the website. A locked one has no cover or pictures here. */
export type SiteAlbum = {
  title: string;
  token: string;
  eventDate: string | null;
  count: number;
  cover: string | null;
  locked: boolean;
  /** Its own page on the website, with the PIN, downloads and favourites. */
  url: string;
  photos: { url: string; width: number | null; height: number | null }[];
};

/** The albums switched on for this website. Live data, so a minute old at most; nothing if the call fails. */
export async function getSiteAlbums(name: string): Promise<SiteAlbum[]> {
  if (!/^[a-z0-9-]{3,30}$/.test(name)) return [];
  try {
    const res = await fetch(`${API_URL}/sites/${name}/albums`, { headers: { Accept: "application/json" }, next: { revalidate: 30, tags: [`site:${name}`] } });
    if (!res.ok) return [];
    const body = await res.json().catch(() => null);
    return Array.isArray(body?.data) ? body.data.map((a: unknown) => camelKeys<SiteAlbum>(a)) : [];
  } catch {
    return [];
  }
}
