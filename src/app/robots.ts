import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** robots.txt: public pages are open to search engines; private and one-off pages aren't. */
export default function robots(): MetadataRoute.Robots {
  const base = site.url.replace(/\/$/, "");
  const isLive = base.includes(site.domain);

  return {
    rules: isLive
      ? {
          userAgent: "*",
          allow: ["/", "/api/buy/"],
          disallow: [
            "/api/",
            "/account",
            "/admin",
            "/checkout",
            "/orders",
            "/messages",
            "/saved",
            "/sell/finish",
            "/verify",
            "/verify-email",
            "/reset-password",
            "/forgot-password",
            "/login",
            "/report",
            "/preview/",
            "/site-preview",
          ],
        }
      : // Preview and test addresses (e.g. *.vercel.app) are never indexed.
        { userAgent: "*", disallow: "/" },
    sitemap: isLive ? [`${base}/sitemap.xml`, `${base}/sites-sitemap.xml`] : undefined,
  };
}
