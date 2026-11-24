import type { Metadata } from "next";
import { cookies } from "next/headers";
import { cache } from "react";
import { brandOf, defaultMark, markDataUrl, type BrandMark } from "@/lib/brand-mark";
import type { ProductQuery, SitePublic, StoreFeed, StoreProductPage, StoreProducts } from "@/lib/sites";
import { TOKEN_COOKIE, laravel } from "./laravel";

export type SiteLookup = { kind: "page"; site: SitePublic } | { kind: "moved"; to: string } | { kind: "missing" } | { kind: "down" };

const token = async () => (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
const withPreview = (preview: string | null, params = new URLSearchParams()) => {
  if (preview) params.set("preview", preview);
  const q = params.toString();
  return q ? `?${q}` : "";
};

/**
 * A business webpage by name. The signed-in owner (the sign-in cookie covers *.rezlify.com)
 * gets their draft; a 15-minute preview link does too; everyone else gets the approved, paid page.
 */
export const getSite = cache(async (name: string, preview: string | null): Promise<SiteLookup> => {
  // "~adadesigns.com": opened on the business's own domain (src/proxy.ts).
  const domain = name.startsWith("~") || name.startsWith("%7E") ? decodeURIComponent(name).slice(1).toLowerCase() : null;
  if (domain ? !/^[a-z0-9.-]{4,120}$/.test(domain) : !/^[a-z0-9-]{1,40}$/.test(name)) return { kind: "missing" };
  try {
    const path = domain ? `/sites/by-domain/${domain}` : `/sites/${name}`;
    const res = await laravel(`${path}${withPreview(preview)}`, { token: await token() });
    if (res.status === 404) return { kind: "missing" };
    if (!res.ok) return { kind: "down" };
    const body = (await res.json()) as { data?: SitePublic; redirectTo?: string };
    if (body.redirectTo) return { kind: "moved", to: body.redirectTo };
    return body.data ? { kind: "page", site: body.data } : { kind: "missing" };
  } catch {
    return { kind: "down" };
  }
});

/** A store's shelves (featured, new, hot, deals, Buy now, most viewed, categories). Null if unavailable. */
export const getSiteStore = cache(async (name: string, preview: string | null): Promise<StoreFeed | null> => {
  try {
    const res = await laravel(`/sites/${name}/store${withPreview(preview)}`, { token: await token() });
    return res.ok ? ((await res.json()) as StoreFeed) : null;
  } catch {
    return null;
  }
});

/** One page of a store's products, 24 at a time. Null if unavailable. */
export async function getSiteProducts(name: string, preview: string | null, query: ProductQuery): Promise<StoreProducts | null> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v) params.set(k, v);
  try {
    const res = await laravel(`/sites/${name}/products${withPreview(preview, params)}`, { token: await token() });
    return res.ok ? ((await res.json()) as StoreProducts) : null;
  } catch {
    return null;
  }
}

/** One product on a store, with more from the same store. "missing" if it isn't there; null if the API is down. */
export const getSiteProduct = cache(async (name: string, preview: string | null, id: string): Promise<StoreProductPage | "missing" | null> => {
  if (!/^[0-9A-Za-z]{26}$/.test(id)) return "missing";
  try {
    const res = await laravel(`/sites/${name}/products/${id}${withPreview(preview)}`, { token: await token() });
    if (res.status === 404) return "missing";
    return res.ok ? ((await res.json()) as StoreProductPage) : null;
  } catch {
    return null;
  }
});

/**
 * Where this webpage's own pages live: "" on name.rezlify.com or the business's own domain
 * (src/proxy.ts maps the paths), /site-render/{name} when opened directly (locally there are no subdomains).
 */
export async function siteBase(name: string, customDomain?: string | null): Promise<string> {
  const { headers } = await import("next/headers");
  const host = ((await headers()).get("host") ?? "").split(":")[0].toLowerCase();
  const own = customDomain ? host === customDomain || host === `www.${customDomain}` : false;
  return own || host.startsWith(`${name}.`) ? "" : `/site-render/${name}`;
}

/** A link to one of the webpage's pages, keeping a shared preview working. */
export function sitePath(base: string, path: string, preview: string | null): string {
  const href = `${base}${path}` || "/";
  return preview ? `${href}${href.includes("?") ? "&" : "?"}preview=${encodeURIComponent(preview)}` : href;
}

/**
 * The browser-tab icon of a business webpage: the picture they uploaded, the icon they made (with
 * a PNG for phone home screens), else their business photo, else their first letter on their colour.
 */
export function siteIcons(site: SitePublic): Metadata["icons"] {
  const brand = brandOf(site.content.brand, site.shop.name);
  const accent = site.content.theme.accent ?? "#0B6B45";

  if (brand.iconType === "upload" && brand.faviconUrl) {
    return { icon: [{ url: brand.faviconUrl }], apple: [{ url: brand.faviconUrl }], shortcut: [{ url: brand.faviconUrl }] };
  }
  if (brand.iconType === "mark" || (brand.iconType === "auto" && brand.logoType === "mark")) {
    const origin = site.customDomain ? `https://${site.customDomain}` : `https://${site.name}.${process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com"}`;
    return {
      icon: [{ url: markDataUrl(brand.mark, accent), type: "image/svg+xml" }],
      // Phones want a picture file; drafts aren't public, so only live pages get one.
      apple: site.mode === "preview" ? undefined : [{ url: `${origin}/brand-icon.png?v=${markVersion(brand.mark, accent)}`, sizes: "180x180" }],
    };
  }
  if (site.shop.logoUrl) return { icon: [{ url: site.shop.logoUrl }], apple: [{ url: site.shop.logoUrl }] };
  const letter = { ...defaultMark(site.shop.name), text: site.shop.name.trim().charAt(0).toUpperCase() || "R" };
  return { icon: [{ url: markDataUrl(letter, accent), type: "image/svg+xml" }] };
}

/** Changes when the icon changes, so phones fetch the new one. */
function markVersion(mark: BrandMark, accent: string): string {
  const text = JSON.stringify([mark, accent]);
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
