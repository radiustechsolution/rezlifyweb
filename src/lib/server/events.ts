import { headers } from "next/headers";
import { cache } from "react";
import { camelKeys } from "@/lib/camel";
import type { EventView } from "@/lib/events";
import { API_URL, clientIp } from "./laravel";

/** One public form or event page, or null when there is none. */
export const getEvent = cache(async (slug: string): Promise<EventView | null | "down"> => {
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return null;
  const send: Record<string, string> = { Accept: "application/json" };
  const ip = clientIp(await headers());
  if (ip && process.env.API_PROXY_KEY) {
    send["X-Client-IP"] = ip;
    send["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  try {
    const res = await fetch(`${API_URL}/events/${slug}`, { headers: send, cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) return "down";
    return camelKeys<EventView>((await res.json()).data);
  } catch {
    return "down";
  }
});
