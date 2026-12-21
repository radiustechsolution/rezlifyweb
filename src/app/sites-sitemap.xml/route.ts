import { API_URL } from "@/lib/server/laravel";

/**
 * rezlify.com/sites-sitemap.xml: a list of every live business website's own sitemap (name.rezlify.com/sitemap.xml),
 * so search engines find new websites by themselves. Rebuilt hourly.
 */
export const revalidate = 3600;

export async function GET() {
  let sites: { name: string; updatedAt: string | null }[] = [];
  try {
    const res = await fetch(`${API_URL}/sitemap`, { headers: { Accept: "application/json" }, next: { revalidate: 3600 } });
    if (res.ok) sites = ((await res.json()) as { sites?: typeof sites }).sites ?? [];
  } catch {
    // API unreachable: an empty list, tried again next hour.
  }
  const rows = sites
    .filter((s) => /^[a-z0-9-]{3,30}$/.test(s.name))
    .map((s) => `  <sitemap><loc>https://${s.name}.rezlify.com/sitemap.xml</loc>${s.updatedAt ? `<lastmod>${new Date(s.updatedAt).toISOString()}</lastmod>` : ""}</sitemap>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</sitemapindex>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
