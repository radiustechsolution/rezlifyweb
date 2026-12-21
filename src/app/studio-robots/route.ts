import { STUDIO_URL } from "@/lib/studio-seo";

/** robots.txt for studio.rezlify.com: the public pages are open, the tools behind sign-in are not. */
export function GET() {
  const live = process.env.NEXT_PUBLIC_VERCEL_ENV === "production";
  const body = live
    ? [
        "User-agent: *",
        "Allow: /$",
        "Allow: /login",
        "Allow: /studio/opengraph-image",
        "Disallow: /api/",
        "Disallow: /website",
        "Disallow: /websites",
        "Disallow: /galleries",
        "Disallow: /orders",
        "Disallow: /enquiries",
        "Disallow: /earnings",
        "Disallow: /products",
        "Disallow: /publish",
        "Disallow: /site-preview",
        "Disallow: /forgot-password",
        "Disallow: /reset-password",
        "Disallow: /verify-email",
        "",
        `Sitemap: ${STUDIO_URL}/sitemap.xml`,
        "",
      ].join("\n")
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
