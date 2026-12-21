import type { MetadataRoute } from "next";
import { rootCategories } from "@/lib/mock/categories";
import { API_URL } from "@/lib/server/laravel";
import { site } from "@/lib/site";
import { tradeGroups } from "@/lib/trades";

/** sitemap.xml: every page Google should know about, including every live ad. Rebuilt hourly. */
export const revalidate = 3600;

type ApiSitemap = {
  listings: { id: string; slug: string; updatedAt: string | null }[];
  sellers: { id: string; updatedAt: string | null }[];
  shops?: { slug: string; updatedAt: string | null }[];
  books?: { token: string; updatedAt: string | null }[];
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();

  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "hourly", priority: 1, lastModified: now },
    ...["/categories", "/how-it-works", "/verified-sellers", "/safety", "/help", "/help/disputes", "/pricing", "/about", "/contact", "/terms", "/privacy"].map(
      (p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: 0.4 }),
    ),
  ];

  // Category pages (each is a filtered search Google is allowed to index).
  const categories: MetadataRoute.Sitemap = rootCategories.flatMap((c) => [
    { url: `${base}/search?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.8, lastModified: now },
    ...c.children.map((s) => ({ url: `${base}/search?category=${s.slug}`, changeFrequency: "daily" as const, priority: 0.7, lastModified: now })),
  ]);

  // "Book an artisan" and a page per trade (Barber, Tailor…).
  const trades: MetadataRoute.Sitemap = [
    { url: `${base}/hire`, changeFrequency: "daily" as const, priority: 0.8, lastModified: now },
    ...tradeGroups.flatMap((g) => g.trades.map((t) => ({ url: `${base}/hire/${t.slug}`, changeFrequency: "daily" as const, priority: 0.7, lastModified: now }))),
  ];

  let data: ApiSitemap = { listings: [], sellers: [] };
  try {
    const res = await fetch(`${API_URL}/sitemap`, { headers: { Accept: "application/json" }, next: { revalidate: 3600 } });
    if (res.ok) data = (await res.json()) as ApiSitemap;
  } catch {
    // API unreachable: still return the fixed pages.
  }

  const ads: MetadataRoute.Sitemap = data.listings.map((l) => ({
    url: `${base}/item/${l.slug}-${l.id}`,
    lastModified: l.updatedAt ? new Date(l.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const sellers: MetadataRoute.Sitemap = data.sellers.map((s) => ({
    url: `${base}/u/${s.id}`,
    lastModified: s.updatedAt ? new Date(s.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.3,
  }));

  const shops: MetadataRoute.Sitemap = (data.shops ?? []).map((s) => ({
    url: `${base}/shops/${s.slug}`,
    lastModified: s.updatedAt ? new Date(s.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const books: MetadataRoute.Sitemap = (data.books ?? []).filter((b) => /^[a-z0-9]{10}$/.test(b.token)).map((b) => ({
    url: `${base}/buy/${b.token}`,
    lastModified: b.updatedAt ? new Date(b.updatedAt) : undefined,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...pages, ...categories, ...trades, ...ads, ...shops, ...books, ...sellers];
}
