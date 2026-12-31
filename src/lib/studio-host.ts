/**
 * Rezlify Studio, the home of the website builder, galleries and the rest of a business's tools, lives on its own
 * address: studio.rezlify.com.
 *
 *   studio.rezlify.com             the Studio home (for now: your websites)
 *   studio.rezlify.com/website     the website builder
 *   studio.rezlify.com/galleries   client galleries
 *   studio.rezlify.com/orders      (also /enquiries, /earnings, /products for the whole account's list, /websites)
 *
 * The same Next.js app serves every domain; src/proxy.ts maps the studio address onto the pages below.
 * The pages themselves still sit at /account/website… so nothing inside them has to change yet.
 * Locally (localhost) and on Vercel previews there is no studio address, so the pages stay where they are.
 */

import { MAIN_ORIGIN } from "./meet-host";

export const STUDIO_HOST = "studio.rezlify.com";
export const STUDIO_ORIGIN = `https://${STUDIO_HOST}`;

/** [address on studio.rezlify.com, the page that serves it]. */
const ROUTES: readonly (readonly [string, string])[] = [
  ["/", "/studio"],
  ["/login", "/studio/login"],
  ["/forgot-password", "/studio/forgot-password"],
  ["/reset-password", "/studio/reset-password"],
  ["/verify-email", "/studio/verify-email"],
  ["/events", "/account/events"],
  ["/attending", "/account/attending"],
  ["/team", "/account/team"],
  ["/websites", "/account/websites"],
  ["/websites/new", "/account/websites/new"],
  ["/own-code", "/account/websites/code"],
  ["/own-code/site", "/account/websites/code/site"],
  ["/website", "/account/website"],
  ["/galleries", "/account/website/galleries"],
  ["/orders", "/account/website/orders"],
  ["/enquiries", "/account/website/enquiries"],
  ["/earnings", "/account/website/earnings"],
  ["/products", "/account/products"],
  ["/website-products", "/account/website/products"],
  ["/publish", "/account/website/publish"],
];

const trim = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** The page behind an address on studio.rezlify.com, or null if it is not one of the Studio's. */
export function pageForStudioPath(path: string): string | null {
  const clean = trim(path);
  return ROUTES.find(([studio]) => studio === clean)?.[1] ?? null;
}

/** The address on studio.rezlify.com for one of those pages (e.g. /account/website/orders gives /orders), or null. */
export function studioPathForPage(path: string): string | null {
  const clean = trim(path);
  return ROUTES.find(([, page]) => page === clean)?.[0] ?? null;
}

/** On the live site the Studio has its own address; locally and on Vercel previews its pages stay where they are. */
const LIVE = process.env.NEXT_PUBLIC_VERCEL_ENV === "production";

/** A link to one of the Studio's pages, written the way the address bar should show it (a query like ?site=… is kept). */
export function studioHref(page: string): string {
  if (!LIVE) return page;
  const [path, query] = page.split("?");
  const short = studioPathForPage(path);
  return short ? `${STUDIO_ORIGIN}${short}${query ? `?${query}` : ""}` : page;
}

/** A link to a page on the marketplace (rezlify.com) from the Studio. */
export function marketHref(path: string): string {
  return LIVE ? `${MAIN_ORIGIN}${path}` : path;
}
