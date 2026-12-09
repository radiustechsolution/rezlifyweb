import { cache } from "react";
import { headers } from "next/headers";
import { camelKeys } from "@/lib/camel";
import { clientIp, laravel } from "./laravel";

/** A client gallery as the people with the link see it. The API never sends where originals are kept. */
export type PublicGalleryPhoto = { id: number; url: string; width: number | null; height: number | null };

export type PublicGallery = {
  title: string;
  eventDate: string | null;
  /** What the photographer allows: nothing, the web size, or the original file. */
  download: "off" | "web" | "original";
  token: string;
  photos: PublicGalleryPhoto[];
  site: { name: string | null; title: string };
};

export type GalleryLookup = { kind: "gallery"; gallery: PublicGallery } | { kind: "missing" } | { kind: "down" };

export const GALLERY_TOKEN = /^[a-z0-9]{24}$/;

/** Fetches a gallery by its private code. Asked for twice in one page load (title and page), fetched once. */
export const getGallery = cache(async (token: string): Promise<GalleryLookup> => {
  if (!GALLERY_TOKEN.test(token)) return { kind: "missing" };
  try {
    const res = await laravel(`/galleries/${token}`, { ip: clientIp(await headers()) });
    if (res.status === 404) return { kind: "missing" };
    if (!res.ok) return { kind: "down" };
    return { kind: "gallery", gallery: camelKeys<{ data: PublicGallery }>(await res.json()).data };
  } catch {
    return { kind: "down" };
  }
});
