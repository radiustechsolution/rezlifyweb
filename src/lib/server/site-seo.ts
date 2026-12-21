import type { PublishedSite } from "./sites";

/** The public address of a business website. */
export const siteOrigin = (name: string) => `https://${name}.rezlify.com`;

const asUrl = (v: unknown): string | null => {
  const s = typeof v === "string" ? v : v && typeof v === "object" && typeof (v as { url?: unknown }).url === "string" ? (v as { url: string }).url : null;
  return s && /^https?:\/\//.test(s) ? s : null;
};

/** The first picture on the website's home page (its hero photo, usually), for the picture shown when the site is shared. */
export function heroPhoto(site: PublishedSite): string | null {
  const home = site.pages.find((p) => p.slug === "") ?? site.pages[0];
  for (const section of home?.sections ?? []) {
    const c = section.content ?? {};
    const one = asUrl(c.photo);
    if (one) return one;
    if (Array.isArray(c.photos)) {
      const first = c.photos.map(asUrl).find(Boolean);
      if (first) return first;
    }
  }
  return null;
}
