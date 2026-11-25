import { NextResponse, type NextRequest } from "next/server";
import { cleanHost, MAIN_HOST, MEET_HOST, MEET_ORIGIN, MAIN_ORIGIN, MEETING_CODE } from "@/lib/meet-host";

/**
 * Runs before every page.
 *
 * 1. meet.rezlify.com shows the meetings pages:
 *      /             → the meetings home (/meet)
 *      /ABCDEFGH23   → that meeting (/meet/ABCDEFGH23)
 *    Anything else there (sign-in, account, ads…) goes to the same page on rezlify.com.
 *
 * 2. rezlify.com/meet… moves to meet.rezlify.com, so old links keep working.
 *
 * 3. name.rezlify.com (any other subdomain) shows that business's webpage (/site-render/{name}),
 *    a store's /products page, products (/p/{slug}-{id}), policies (/policies/{key}) and /track,
 *    each portfolio project (/work/{id}), a template website's /services, /services/{slug}, /about,
 *    /work and /contact, and /brand-icon.png (the icon they made, for phones).
 *    Any other path goes back home.
 *
 * 4. A business's own domain (adadesigns.com, connected in their builder) shows their webpage too.
 *
 * 5. Older sign-ins only worked on rezlify.com itself. The first visit swaps that cookie for
 *    one that also works on meet.rezlify.com, so nobody has to sign in again.
 *
 * Localhost and Vercel previews aren't touched: meetings stay on /meet there.
 */

const TOKEN_COOKIE = "rz_token";
const SHARED_MARK = "rz_shared";
const TOKEN_MAX_AGE = 60 * 60 * 24 * 30;

/** Top-level pages of the marketplace, so they're never mistaken for a meeting code. */
const SITE_PAGES = new Set([
  "about", "account", "admin", "bookings", "c", "categories", "checkout", "contact", "feed",
  "forgot-password", "help", "hire", "artisans", "how-it-works", "item", "lawyers", "login", "messages",
  "orders", "posts", "pricing", "privacy", "receipts", "report", "reset-password", "safety",
  "saved", "search", "sell", "shops", "terms", "u", "verified-sellers", "verify", "verify-email",
]);

/** Files and app internals that every address serves as they are. */
function isAsset(path: string): boolean {
  return (
    path.startsWith("/api/") ||
    path.startsWith("/_next/") ||
    path.startsWith("/brand/") ||
    path.startsWith("/fonts/") ||
    path.startsWith("/opengraph-image") ||
    /\.[a-z0-9]+$/i.test(path)
  );
}

function meetAddress(request: NextRequest, path: string): NextResponse {
  const { search } = request.nextUrl;

  if (isAsset(path)) return NextResponse.next();

  // Home of the meet address.
  if (path === "/") return NextResponse.rewrite(new URL(`/meet${search}`, request.url));

  // meet.rezlify.com/meet/CODE → the short form.
  if (path === "/meet" || path.startsWith("/meet/")) {
    const rest = path.slice("/meet".length) || "/";
    return NextResponse.redirect(`${MEET_ORIGIN}${rest}${search}`, 308);
  }

  // A meeting code.
  const segment = path.slice(1);
  if (MEETING_CODE.test(segment) && !SITE_PAGES.has(segment.toLowerCase())) {
    return NextResponse.rewrite(new URL(`/meet/${segment}${search}`, request.url));
  }

  // Everything else lives on the marketplace.
  return NextResponse.redirect(`${MAIN_ORIGIN}${path}${search}`, 307);
}

/** Swaps an older rezlify.com-only sign-in cookie for one that also works on meet.rezlify.com. */
function shareSignIn(request: NextRequest, response: NextResponse): NextResponse {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (!token || request.cookies.get(SHARED_MARK)) return response;

  const value = encodeURIComponent(token);
  // Remove the old one (it was set without a domain)…
  response.headers.append("Set-Cookie", `${TOKEN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  // …and set the same sign-in for every rezlify.com address.
  response.headers.append(
    "Set-Cookie",
    `${TOKEN_COOKIE}=${value}; Domain=.${MAIN_HOST}; Path=/; Max-Age=${TOKEN_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
  );
  response.headers.append("Set-Cookie", `${SHARED_MARK}=1; Domain=.${MAIN_HOST}; Path=/; Max-Age=${60 * 60 * 24 * 365}; Secure; SameSite=Lax`);
  return response;
}

/** The pages a business webpage has besides its home (and /work/{id}). */
// Services template websites also have /services, /about, /work and /contact (others send them home).
const SITE_SUBPAGES = new Set(["/products", "/track", "/services", "/about", "/work", "/contact"]);

/** name.rezlify.com: a business webpage. Its home and its own pages; anything else goes back home. */
function businessSite(request: NextRequest, name: string, path: string): NextResponse {
  // The icon they made, as a picture for phone home screens (it ends in .png but is a page of theirs).
  if (path === "/brand-icon.png") return NextResponse.rewrite(new URL(`/site-render/${name}/brand-icon.png${request.nextUrl.search}`, request.url));
  if (isAsset(path)) return NextResponse.next();
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const isWork = /^\/work\/\d{1,10}$/.test(clean);
  // A store's product: /p/{slug}-{id}
  const isProduct = /^\/p\/[a-z0-9-]{0,140}[0-9A-Za-z]{26}$/.test(clean);
  const isPolicy = /^\/policies\/(shipping|returns|privacy|terms)$/.test(clean);
  // One service: /services/{slug}
  const isService = /^\/services\/[a-z0-9-]{1,70}$/.test(clean);
  if (clean !== "/" && !SITE_SUBPAGES.has(clean) && !isWork && !isProduct && !isPolicy && !isService) return NextResponse.redirect(new URL("/", request.url), 307);
  const sub = clean === "/" ? "" : clean;
  return NextResponse.rewrite(new URL(`/site-render/${name}${sub}${request.nextUrl.search}`, request.url));
}

/**
 * Any other domain pointed at this website: a business's own domain. Not our own addresses,
 * local development or Vercel's preview addresses.
 */
function isOwnDomain(host: string): boolean {
  if (!host || !host.includes(".")) return false;
  if (host === MAIN_HOST || host.endsWith(`.${MAIN_HOST}`)) return false;
  if (host.endsWith(".vercel.app") || host === "127.0.0.1" || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  return true;
}

/** The subdomain if this is a business webpage address (not www or meet), else null. */
function siteName(host: string): string | null {
  if (!host.endsWith(`.${MAIN_HOST}`)) return null;
  const name = host.slice(0, -`.${MAIN_HOST}`.length);
  if (!/^[a-z0-9-]{1,40}$/.test(name) || name === "www" || `${name}.${MAIN_HOST}` === MEET_HOST) return null;
  return name;
}

export function proxy(request: NextRequest) {
  const host = cleanHost(request.headers.get("host"));
  const path = request.nextUrl.pathname;

  if (host === MEET_HOST) return meetAddress(request, path);

  const site = siteName(host);
  if (site) return businessSite(request, site, path);

  // A business's own domain: the page looks it up by domain ("~" marks it).
  if (isOwnDomain(host)) return businessSite(request, `~${host.replace(/^www\./, "")}`, path);

  if (host !== MAIN_HOST && host !== `www.${MAIN_HOST}`) return NextResponse.next();

  // The page route behind name.rezlify.com isn't an address on the marketplace itself.
  if (path.startsWith("/site-render/")) {
    const name = path.split("/")[2] ?? "";
    return NextResponse.redirect(`https://${name}.${MAIN_HOST}/`, 307);
  }

  // Meetings moved to their own address.
  if (path === "/meet" || path.startsWith("/meet/")) {
    const rest = path.slice("/meet".length) || "/";
    return NextResponse.redirect(`${MEET_ORIGIN}${rest}${request.nextUrl.search}`, 308);
  }

  const response = NextResponse.next();
  return path.startsWith("/api/") ? response : shareSignIn(request, response);
}

export const config = {
  // Skip Next's own files; everything else (pages and /api) comes through here.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png).*)"],
};
