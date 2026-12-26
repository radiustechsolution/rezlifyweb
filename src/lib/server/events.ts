import { headers } from "next/headers";
import { cache } from "react";
import { camelKeys } from "@/lib/camel";
import type { EventView } from "@/lib/events";
import { API_URL, clientIp } from "./laravel";

// When a crowd opens one page at once, the API is asked once every few seconds, not once each.
const recent = new Map<string, { at: number; event: Promise<EventView | null | "down"> }>();

/** A public page as the API last gave it, no more than five seconds ago. */
export function readEvent(slug: string, send: Record<string, string>): Promise<EventView | null | "down"> {
  const found = recent.get(slug);
  if (found && Date.now() - found.at < 5000) return found.event;
  const event = askApi(slug, send);
  if (recent.size > 200) recent.clear();
  recent.set(slug, { at: Date.now(), event });
  // Only a real page is kept: a new or a failed one is asked for again straight away.
  void event.then((e) => {
    if ((e === null || e === "down") && recent.get(slug)?.event === event) recent.delete(slug);
  });
  return event;
}

async function askApi(slug: string, send: Record<string, string>): Promise<EventView | null | "down"> {
  try {
    const res = await fetch(`${API_URL}/events/${slug}`, { headers: send, cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) return "down";
    return camelKeys<EventView>((await res.json()).data);
  } catch {
    return "down";
  }
}

/** One public form or event page, or null when there is none. */
export const getEvent = cache(async (slug: string): Promise<EventView | null | "down"> => {
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return null;
  const send: Record<string, string> = { Accept: "application/json" };
  const ip = clientIp(await headers());
  if (ip && process.env.API_PROXY_KEY) {
    send["X-Client-IP"] = ip;
    send["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  return readEvent(slug, send);
});
