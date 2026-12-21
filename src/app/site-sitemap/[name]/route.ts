import { categorySlug } from "@/components/site-templates/anchor/helpers";
import { findShelfBook } from "@/components/site-templates/hearth/shelfFind";
import { slugsOf } from "@/components/site-templates/hearth/slugs";
import { items } from "@/components/site-templates/anchor/helpers";
import type { Book } from "@/components/site-templates/hearth/Books";
import { publishedSource } from "@/lib/server/store-data";
import { getPublishedSite } from "@/lib/server/sites";
import { siteOrigin } from "@/lib/server/site-seo";

/** sitemap.xml for name.rezlify.com: its pages, its products, their categories and the books on its shelf. */
export const revalidate = 3600;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const found = await getPublishedSite(name);
  if (found.kind !== "site") return new Response("Not found", { status: 404 });
  const { site } = found;
  const origin = siteOrigin(name);
  const urls = new Map<string, string>();
  const add = (path: string, priority: string) => {
    if (!urls.has(path)) urls.set(path, priority);
  };

  for (const page of site.pages) add(page.slug ? `/${page.slug}` : "/", page.slug ? "0.7" : "1.0");

  // Products, read a hundred at a time (a big shop can have thousands).
  const source = publishedSource(name);
  const categories = new Set<string>();
  for (let offset = 0, round = 0; round < 50; round++) {
    const slice = await source({ offset, limit: 100 });
    if (!slice || slice.data.length === 0) break;
    for (const p of slice.data) add(`/shop/${p.slug}`, "0.6");
    for (const c of slice.categories ?? []) if (c.count > 0) categories.add(c.name);
    offset += slice.data.length;
    if (offset >= slice.total) break;
  }
  for (const c of categories) add(`/category/${categorySlug(c)}`, "0.5");

  // Books on a bookshelf website.
  if (site.templateKey === "shelf") {
    for (const section of site.pages.flatMap((p) => p.sections).filter((s) => s.type === "books" && s.variant === "grid")) {
      const list = items<Book>(section.content);
      slugsOf(list.map((b) => b.title), "book").forEach((slug) => {
        if (findShelfBook(site, slug)) add(`/book/${slug}`, "0.7");
      });
    }
  }

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    [...urls].map(([path, pr]) => `  <url><loc>${esc(origin + path)}</loc><priority>${pr}</priority></url>`).join("\n") +
    "\n</urlset>\n";
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
