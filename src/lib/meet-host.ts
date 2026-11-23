/**
 * Video meetings live on their own address: meet.rezlify.com.
 *
 *   meet.rezlify.com              the meetings home
 *   meet.rezlify.com/ABCDEFGH23   a meeting's lobby and room
 *
 * The same Next.js app serves both domains; src/proxy.ts maps the meet address onto the
 * /meet pages. Locally (localhost) and on Vercel previews there is no meet address,
 * so everything stays on /meet as before.
 */

export const MAIN_HOST = "rezlify.com";
export const MEET_HOST = "meet.rezlify.com";
export const MAIN_ORIGIN = `https://${MAIN_HOST}`;
export const MEET_ORIGIN = `https://${MEET_HOST}`;

/** Meeting codes in the address (6 to 12 letters and numbers). */
export const MEETING_CODE = /^[A-Za-z0-9]{6,12}$/;

/** Strips the port and lowercases a Host header. */
export function cleanHost(host: string | null | undefined): string {
  return (host ?? "").toLowerCase().replace(/:\d+$/, "");
}

/** rezlify.com, www.rezlify.com, meet.rezlify.com… (not localhost or Vercel previews). */
export function isRezlifyHost(host: string | null | undefined): boolean {
  const h = cleanHost(host);
  return h === MAIN_HOST || h.endsWith(`.${MAIN_HOST}`);
}

/**
 * Where the "Video meetings" links in the marketplace point.
 * On the live site that's the meet address; everywhere else, /meet.
 * (Vercel sets NEXT_PUBLIC_VERCEL_ENV; if it's missing, /meet still redirects on the live site.)
 */
export const MEET_HOME_HREF = process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? MEET_ORIGIN : "/meet";

/* ---- In the browser only (call from effects and click handlers, not while rendering on the server) ---- */

/** True when this page is open on meet.rezlify.com. */
export function onMeetHost(): boolean {
  return typeof window !== "undefined" && window.location.hostname === MEET_HOST;
}

/** On the live site: meet.rezlify.com. Elsewhere: this site's /meet. */
function meetBase(): string {
  if (typeof window === "undefined") return MEET_ORIGIN;
  return isRezlifyHost(window.location.hostname) ? MEET_ORIGIN : `${window.location.origin}/meet`;
}

/** The full link to share, e.g. https://meet.rezlify.com/ABCDEFGH23 */
export function meetingUrl(code: string): string {
  return `${meetBase()}/${code}`;
}

/** A link to a meeting from inside the meetings pages: short on the meet address. */
export function meetingPath(code: string): string {
  if (onMeetHost()) return `/${code}`;
  if (typeof window !== "undefined" && isRezlifyHost(window.location.hostname)) return `${MEET_ORIGIN}/${code}`;
  return `/meet/${code}`;
}

/** The meetings home from inside the meetings pages. */
export function meetHomePath(): string {
  if (onMeetHost()) return "/";
  if (typeof window !== "undefined" && isRezlifyHost(window.location.hostname)) return MEET_ORIGIN;
  return "/meet";
}

/**
 * Sign-in for someone who opened a meeting without being signed in.
 * Sign-in lives on rezlify.com; afterwards they come straight back to the meeting.
 */
export function meetLoginHref(): string {
  if (!onMeetHost()) {
    const back = `${window.location.pathname}${window.location.search}`;
    return `/login?next=${encodeURIComponent(back)}`;
  }
  return `${MAIN_ORIGIN}/login?next=${encodeURIComponent(window.location.href)}`;
}

/** Sign-in may send people back to our own pages, or to a meeting on the meet address. */
/** A business webpage on a rezlify.com address (signing in from a store comes back to it). */
export function isRezlifySiteReturn(next: string): boolean {
  try {
    const url = new URL(next);
    return url.protocol === "https:" && url.hostname.endsWith(`.${MAIN_HOST}`);
  } catch {
    return false;
  }
}

export function isMeetReturn(next: string): boolean {
  try {
    const url = new URL(next);
    return url.protocol === "https:" && url.hostname === MEET_HOST;
  } catch {
    return false;
  }
}
