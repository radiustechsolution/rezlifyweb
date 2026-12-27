/**
 * events.rezlify.com holds the two pages people need around a show:
 *
 *   events.rezlify.com/check   anyone can see whether a ticket code is genuine
 *   events.rezlify.com/door    the scanner for the people at the entrance
 *
 * The same Next.js app serves it; src/proxy.ts does the routing.
 * Locally (localhost) and on Vercel previews the pages stay at /check and /door.
 */

import { MAIN_ORIGIN } from "./meet-host";

export const EVENTS_HOST = "events.rezlify.com";
export const EVENTS_ORIGIN = `https://${EVENTS_HOST}`;

const LIVE = process.env.NEXT_PUBLIC_VERCEL_ENV === "production";

/** Links from other addresses to the ticket check. */
export const CHECK_HREF = LIVE ? `${EVENTS_ORIGIN}/check` : "/check";

/** The door page without a team link: it says how to get one. */
export const DOOR_HREF = LIVE ? `${EVENTS_ORIGIN}/door` : "/door";

/** The door team's link. The token sits after the #, so it is never sent to the server with the page. */
export const doorAddress = (token: string) => `${LIVE ? EVENTS_ORIGIN : window.location.origin}/door#${token}`;

/** Back to the marketplace from the events address. */
export const HOME_HREF = LIVE ? MAIN_ORIGIN : "/";
export const eventPageHref = (slug: string) => `${LIVE ? MAIN_ORIGIN : ""}/e/${slug}`;
