import { camelKeys } from "./camel";
import { siteHeaders } from "./site-current";
import type { PublishedProduct, PublishedSite } from "./server/sites";

/** A slice of a shop's visible products, as the API sends it. */
export type Slice = { data: PublishedProduct[]; total: number; all: number; categories: { name: string; count: number }[] };
export type SliceParams = Partial<{ offset: number; limit: number; q: string; category: string; categories: string[]; ids: number[]; exclude: number; slug: string; tab: string; sort: string; min: number; max: number }>;

export function toQuery(p: SliceParams): string {
  const q = new URLSearchParams();
  if (p.offset) q.set("offset", String(p.offset));
  if (p.limit) q.set("limit", String(p.limit));
  if (p.q) q.set("q", p.q);
  if (p.category) q.set("category", p.category);
  if (p.categories?.length) q.set("categories", p.categories.join(","));
  if (p.ids?.length) q.set("ids", p.ids.join(","));
  if (p.exclude) q.set("exclude", String(p.exclude));
  if (p.slug) q.set("slug", p.slug);
  if (p.tab) q.set("tab", p.tab);
  if (p.sort) q.set("sort", p.sort);
  if (p.min) q.set("min", String(p.min));
  if (p.max) q.set("max", String(p.max));
  const s = q.toString();
  return s ? `?${s}` : "";
}

/**
 * Asks the server for more of a shop's products from the visitor's browser: the live shop, or the owner's own
 * preview. A shared preview link has no such address (its products come with the page), so it answers null.
 */
export async function fetchSlice(site: Pick<PublishedSite, "name" | "basePath">, params: SliceParams): Promise<Slice | null> {
  const live = !site.basePath;
  const owner = site.basePath === "/site-preview";
  if (!live && !owner) return null;
  try {
    const res = await fetch(live ? `/api/site-store/${site.name}/products${toQuery(params)}` : `/api/me/site/store-products${toQuery(params)}`, {
      headers: { Accept: "application/json", ...(owner ? siteHeaders() : {}) },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    return Array.isArray(body?.data) ? camelKeys<Slice>(body) : null;
  } catch {
    return null;
  }
}
