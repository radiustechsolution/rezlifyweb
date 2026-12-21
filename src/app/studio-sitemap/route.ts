import { STUDIO_URL } from "@/lib/studio-seo";

/** sitemap.xml for studio.rezlify.com: the Studio's public pages. */
export function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const pages: [string, string, string][] = [
    ["/", "weekly", "1.0"],
    ["/login", "monthly", "0.6"],
  ];
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    pages.map(([p, f, pr]) => `  <url><loc>${STUDIO_URL}${p}</loc><lastmod>${today}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority></url>`).join("\n") +
    "\n</urlset>\n";
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
