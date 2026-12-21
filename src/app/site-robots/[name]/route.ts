import { getPublishedSite } from "@/lib/server/sites";
import { siteOrigin } from "@/lib/server/site-seo";

/** robots.txt for name.rezlify.com: a live website is open to search engines, with its own sitemap. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const found = await getPublishedSite(name);
  const live = process.env.NEXT_PUBLIC_VERCEL_ENV === "production" && found.kind === "site";
  const body = live
    ? `User-agent: *\nAllow: /\nDisallow: /shop/order\n\nSitemap: ${siteOrigin(name)}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
