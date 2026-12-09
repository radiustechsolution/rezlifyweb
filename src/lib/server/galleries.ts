import { cache } from "react";
import { cookies, headers } from "next/headers";
import { camelKeys } from "@/lib/camel";
import { API_URL, clientIp } from "./laravel";

/** A client gallery as the people with the link see it. The API never sends where originals are kept. */
export type PublicGalleryPhoto = { id: number; url: string; width: number | null; height: number | null; favourite: boolean };

export type PublicGallery = {
  title: string;
  eventDate: string | null;
  /** What the photographer allows: nothing, the web size, or the original file. */
  download: "off" | "web" | "original";
  token: string;
  /** Whether clients may heart pictures. */
  allowFavourites: boolean;
  photos: PublicGalleryPhoto[];
  site: { name: string | null; title: string };
};

export type GalleryLookup =
  | { kind: "gallery"; gallery: PublicGallery }
  /** Behind a PIN the visitor has not entered yet. Only the photographer's name is known. */
  | { kind: "locked"; siteTitle: string }
  | { kind: "expired" }
  | { kind: "missing" }
  | { kind: "down" };

export const GALLERY_TOKEN = /^[a-z0-9]{24}$/;

/** The cookie that remembers a visitor entered the right PIN for one gallery. */
export const accessCookie = (token: string) => `rz_g_${token}`;

/** The pass the API hands out after a right PIN: 64 hex characters. Anything else is ignored. */
const ACCESS = /^[a-f0-9]{64}$/;

/** Headers for calling the public gallery API as one visitor: their address, and their PIN pass if they have one. */
export function galleryHeaders({ ip, access, json }: { ip?: string; access?: string | null; json?: boolean }): Record<string, string> {
  const out: Record<string, string> = { Accept: "application/json" };
  if (json) out["Content-Type"] = "application/json";
  if (ip && process.env.API_PROXY_KEY) {
    out["X-Client-IP"] = ip;
    out["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  if (access && ACCESS.test(access)) out["X-Gallery-Access"] = access;
  return out;
}

/** Fetches a gallery by its private code. Asked for twice in one page load (title and page), fetched once. */
export const getGallery = cache(async (token: string): Promise<GalleryLookup> => {
  if (!GALLERY_TOKEN.test(token)) return { kind: "missing" };
  try {
    const access = (await cookies()).get(accessCookie(token))?.value;
    const res = await fetch(`${API_URL}/galleries/${token}`, { headers: galleryHeaders({ ip: clientIp(await headers()), access }), cache: "no-store" });

    if (res.status === 404) return { kind: "missing" };
    if (res.status === 410) return { kind: "expired" };
    if (res.status === 401) {
      const body = await res.json().catch(() => ({}));
      return body?.pin_required ? { kind: "locked", siteTitle: String(body?.site?.title ?? "") } : { kind: "down" };
    }
    if (!res.ok) return { kind: "down" };
    return { kind: "gallery", gallery: camelKeys<{ data: PublicGallery }>(await res.json()).data };
  } catch {
    return { kind: "down" };
  }
});
