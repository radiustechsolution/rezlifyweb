import { NextResponse, type NextRequest } from "next/server";
import { cleanHost, MAIN_HOST, MEET_HOST, MEET_ORIGIN, MAIN_ORIGIN, MEETING_CODE } from "@/lib/meet-host";
import { EVENTS_HOST, EVENTS_ORIGIN } from "@/lib/events-host";
import { AI_HOST, AI_ORIGIN } from "@/lib/ai-host";
import { pageForStudioPath, STUDIO_HOST, STUDIO_ORIGIN, studioPathForPage } from "@/lib/studio-host";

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
 *    studio.rezlify.com shows the Studio (website builder, galleries, orders…): see src/lib/studio-host.ts.
 *    Anything else there (sign-in, the marketplace…) goes to the same page on rezlify.com, and
 *    rezlify.com/account/website… moves to studio.rezlify.com, so old links and emails keep working.
 *
 * 3. name.rezlify.com (any other subdomain) shows that business's website (/site-render/{name}):
 *    its home and its pages (/about, /give…). Any deeper path goes back home, except a client
 *    gallery's private link (/gallery/{24-letter code}), which is its own page.
 *    Another domain pointed here goes to rezlify.com. It's a temporary redirect (307), so
 *    those addresses can be used again later.
 *
 * 4. Older sign-ins only worked on rezlify.com itself. The first visit swaps that cookie for
 *    one that also works on meet.rezlify.com, so nobody has to sign in again.
 *
 * Localhost and Vercel previews aren't touched: meetings stay on /meet there.
 */

const TOKEN_COOKIE = "rz_token";
const SHARED_MARK = "rz_shared";
const TOKEN_MAX_AGE = 60 * 60 * 24 * 30;

/** Top-level pages of the marketplace, so they're never mistaken for a meeting code. */
const SITE_PAGES = new Set([
  "about", "account", "admin", "bookings", "c", "categories", "check", "checkout", "door", "contact", "feed",
  "forgot-password", "help", "hire", "artisans", "how-it-works", "item", "lawyers", "login", "messages",
  "orders", "posts", "pricing", "privacy", "receipts", "report", "report-website", "reset-password", "safety",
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

/** events.rezlify.com: the ticket check and the door scanner. Everything else is on the marketplace. */
function eventsAddress(request: NextRequest, path: string): NextResponse {
  if (isAsset(path)) return NextResponse.next();
  const { search } = request.nextUrl;
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (clean === "/check" || clean === "/door") return NextResponse.next();
  if (clean === "/") return NextResponse.redirect(`${EVENTS_ORIGIN}/check${search}`, 307);
  return NextResponse.redirect(`${MAIN_ORIGIN}${path}${search}`, 307);
}

/** ai.rezlify.com: Rezlify AI and its help page. Everything else is on the marketplace. */
function aiAddress(request: NextRequest, path: string): NextResponse {
  const { search } = request.nextUrl;
  if (isAsset(path)) return NextResponse.next();
  if (path === "/") return NextResponse.rewrite(new URL(`/rezai${search}`, request.url));
  if (path === "/rezai") return NextResponse.redirect(`${AI_ORIGIN}/${search}`, 307);
  if (path === "/help") return NextResponse.rewrite(new URL(`/rezai/help${search}`, request.url));
  if (path === "/rezai/help") return NextResponse.redirect(`${AI_ORIGIN}/help${search}`, 307);
  return NextResponse.redirect(`${MAIN_ORIGIN}${path}${search}`, 307);
}

/** studio.rezlify.com: the Studio's own pages. The marketplace's pages stay on rezlify.com. */
function studioAddress(request: NextRequest, path: string): NextResponse {
  const { search } = request.nextUrl;

  // The Studio has its own robots.txt and sitemap, so search engines find its public pages.
  if (path === "/robots.txt") return NextResponse.rewrite(new URL("/studio-robots", request.url));
  if (path === "/sitemap.xml") return NextResponse.rewrite(new URL("/studio-sitemap", request.url));

  if (isAsset(path)) return NextResponse.next();

  // The live preview beside the editor must load from this address too: the cookie that says which of the
  // owner's websites is open belongs to this address, so on rezlify.com the preview would show the oldest one.
  if (path === "/site-preview" || path.startsWith("/site-preview/")) return NextResponse.next();

  // Not signed in (and search engines): the Studio home shows what the Studio is, with a way to sign up.
  if ((path === "/" || path === "") && !request.cookies.get(TOKEN_COOKIE)?.value) {
    return NextResponse.rewrite(new URL(`/studio-welcome${search}`, request.url));
  }

  const page = pageForStudioPath(path);
  if (page) return NextResponse.rewrite(new URL(`${page}${search}`, request.url));

  // The long form (/account/website/orders) shows as the short one (/orders).
  const short = studioPathForPage(path);
  if (short) return NextResponse.redirect(`${STUDIO_ORIGIN}${short}${search}`, 307);

  // Everything else lives on the marketplace (sign-in included: they come back afterwards).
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

/** The pages a business website has: its home, and one level of pages like /about or /give. */
const SITE_PAGE = /^\/((shop|book|category)\/)?[a-z0-9]+(-[a-z0-9]+)*$/;

/** A client gallery's private link: /gallery/ then the 24-character code the photographer shares. */
const GALLERY_LINK = /^\/gallery\/[a-z0-9]{24}\/?$/;

/** name.rezlify.com: a business website. Anything that isn't one of its pages goes back to its home. */
function businessSite(request: NextRequest, name: string, path: string): NextResponse {
  // Each website has its own robots.txt and sitemap, so search engines find all its pages.
  if (path === "/robots.txt") return NextResponse.rewrite(new URL(`/site-robots/${name}`, request.url));
  if (path === "/sitemap.xml") return NextResponse.rewrite(new URL(`/site-sitemap/${name}`, request.url));
  if (isAsset(path) || GALLERY_LINK.test(path)) return NextResponse.next();
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (clean !== "/" && !SITE_PAGE.test(clean)) return NextResponse.redirect(new URL("/", request.url), 307);
  return NextResponse.rewrite(new URL(`/site-render/${name}${clean === "/" ? "" : clean}${request.nextUrl.search}`, request.url));
}

/** The subdomain if this is a business website address (not www or meet), else null. */
function siteName(host: string): string | null {
  if (!host.endsWith(`.${MAIN_HOST}`)) return null;
  const name = host.slice(0, -`.${MAIN_HOST}`.length);
  if (!/^[a-z0-9-]{3,30}$/.test(name) || name === "www" || `${name}.${MAIN_HOST}` === MEET_HOST || `${name}.${MAIN_HOST}` === STUDIO_HOST || `${name}.${MAIN_HOST}` === EVENTS_HOST) return null;
  return name;
}

/**
 * Another rezlify.com subdomain, or someone else's domain pointed here.
 * Not rezlify.com, www, local development or Vercel's preview addresses.
 */
function isOtherAddress(host: string): boolean {
  if (!host || !host.includes(".")) return false;
  if (host === MAIN_HOST || host === `www.${MAIN_HOST}`) return false;
  if (host.endsWith(".vercel.app") || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  return true;
}

/** Our own addresses that may send changes to each other. */
const OUR_ORIGINS = new Set([MAIN_ORIGIN, `https://${MAIN_HOST}`, `https://www.${MAIN_HOST}`, MEET_ORIGIN, STUDIO_ORIGIN, EVENTS_ORIGIN, AI_ORIGIN]);

/**
 * People's own code runs on name.sites.rezlify.com. Browsers count that as the same site as rezlify.com and send the
 * sign-in cookie along, so a change asked for from there (or from any other subdomain posing as ours) is refused.
 */
function fromAnotherAddress(request: NextRequest): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return false;
  const origin = request.headers.get("origin") ?? "";
  if (/^https?:\/\/([a-z0-9-]+\.)*sites\.rezlify\.com(:\d+)?$/i.test(origin)) return true;
  if (request.headers.get("sec-fetch-site") !== "same-site") return false;
  // A page may always post to its own address (a business website at name.rezlify.com).
  return !OUR_ORIGINS.has(origin) && origin !== `https://${cleanHost(request.headers.get("host"))}`;
}

export function proxy(request: NextRequest) {
  if (fromAnotherAddress(request)) return NextResponse.json({ message: "This request is not allowed from that address." }, { status: 403 });

  const host = cleanHost(request.headers.get("host"));
  const path = request.nextUrl.pathname;

  if (host === MEET_HOST) return meetAddress(request, path);
  if (host === STUDIO_HOST) return studioAddress(request, path);
  if (host === EVENTS_HOST) return eventsAddress(request, path);
  if (host === AI_HOST) return aiAddress(request, path);

  const name = siteName(host);
  if (name) return businessSite(request, name, path);

  if (isOtherAddress(host)) {
    return isAsset(path) ? NextResponse.next() : NextResponse.redirect(`${MAIN_ORIGIN}/`, 307);
  }

  if (host !== MAIN_HOST && host !== `www.${MAIN_HOST}`) return NextResponse.next();

  // The route behind name.rezlify.com isn't an address on the marketplace itself.
  if (path.startsWith("/site-render/")) {
    const owner = path.split("/")[2] ?? "";
    return NextResponse.redirect(`https://${owner}.${MAIN_HOST}/`, 307);
  }

  // The ticket check and the door scanner live on events.rezlify.com.
  if (path === "/check" || path === "/door") return NextResponse.redirect(`${EVENTS_ORIGIN}${path}${request.nextUrl.search}`, 307);

  // Rezlify AI has its own address.
  if (path === "/rezai") return shareSignIn(request, NextResponse.redirect(`${AI_ORIGIN}/${request.nextUrl.search}`, 307));

  // Meetings moved to their own address.
  if (path === "/meet" || path.startsWith("/meet/")) {
    const rest = path.slice("/meet".length) || "/";
    return NextResponse.redirect(`${MEET_ORIGIN}${rest}${request.nextUrl.search}`, 308);
  }

  // The Studio moved to its own address. The sign-in cookie is upgraded on the way, so nobody signs in twice.
  const studio = studioPathForPage(path);
  if (studio) return shareSignIn(request, NextResponse.redirect(`${STUDIO_ORIGIN}${studio}${request.nextUrl.search}`, 307));

  const response = NextResponse.next();
  return path.startsWith("/api/") ? response : shareSignIn(request, response);
}

export const config = {
  // Skip Next's own files; everything else (pages and /api) comes through here.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png).*)"],
};
