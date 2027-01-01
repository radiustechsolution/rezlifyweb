/**
 * Rezlify AI, the website builder you talk to, lives on its own address: ai.rezlify.com.
 * The same Next.js app serves it (see src/proxy.ts); locally the page is at /rezai.
 */

import { MAIN_ORIGIN } from "./meet-host";

export const AI_HOST = "ai.rezlify.com";
export const AI_ORIGIN = `https://${AI_HOST}`;

/** Sign-in lives on rezlify.com and may send people back here. */
export function isAiReturn(next: string): boolean {
  try {
    const url = new URL(next);
    return url.protocol === "https:" && url.hostname === AI_HOST;
  } catch {
    return false;
  }
}

/** In the browser: a page of the main site, whichever address this is open on. */
export function mainHref(path: string): string {
  return window.location.hostname === AI_HOST ? `${MAIN_ORIGIN}${path}` : path;
}

/** In the browser: sign in (or confirm the email) and come back to where you are. */
export function returnHref(page: "/login" | "/verify-email"): string {
  const here = window.location.hostname === AI_HOST ? window.location.href : `${window.location.pathname}${window.location.search}`;
  return mainHref(`${page}?next=${encodeURIComponent(here)}`);
}

/** In the browser: a page of Rezlify AI itself. Locally its pages live under /rezai. */
export function aiHref(path: "/" | "/help"): string {
  if (window.location.hostname === AI_HOST) return path;
  return path === "/" ? "/rezai" : `/rezai${path}`;
}
