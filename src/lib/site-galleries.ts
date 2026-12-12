"use client";

import { camelKeys } from "./camel";
import { siteHeaders } from "./site-current";
import { call, json, SiteError } from "./site-builder";

/** The photographer's client galleries (projects), as the API sends them. */
export type GalleryDownload = "off" | "web" | "original";

export type GalleryPhoto = {
  id: number;
  url: string;
  width: number | null;
  height: number | null;
  /** A client hearted it. */
  favourite: boolean;
  /** The file name it was uploaded with, to find it among the originals. */
  name: string | null;
  /** Only in the browser: a copy made on the device, shown while a just-sent picture's saved copy loads. */
  preview?: string;
};

export type Gallery = {
  id: number;
  title: string;
  eventDate: string | null;
  download: GalleryDownload;
  token: string;
  shareUrl: string;
  isActive: boolean;
  /** The PIN people must enter to open the link, if the photographer set one. */
  pin: string | null;
  /** The last day the link works (YYYY-MM-DD), or null for no end. */
  expiresAt: string | null;
  isExpired: boolean;
  /** Whether clients may heart pictures, and how many they have picked. */
  allowFavourites: boolean;
  favouriteCount: number;
  /** How many pictures the project may hold (20 on the free plan). */
  photoLimit: number;
  photoCount: number;
  /** When the paid pack ends, if one is running; and whether one ran out. */
  packExpiresAt: string | null;
  packExpired: boolean;
  /** The free size, which a project goes back to when a pack ends. */
  freePhotos: number;
  cover: string | null;
  /** The website this project is shown on, when its owner switched "Show on my website" on. */
  showcaseSiteId: string | null;
  photos: GalleryPhoto[];
};

export type GalleryInput = Partial<{
  title: string;
  download: GalleryDownload;
  event_date: string | null;
  is_active: boolean;
  allow_favourites: boolean;
  pin: string | null;
  expires_at: string | null;
  showcase_site_id: string | null;
}>;

/** What the upload answers with: the new picture, and how many the project now holds. */
export type UploadedPhoto = GalleryPhoto & { photoCount: number };

/** The kinds of picture the API accepts. */
export const GALLERY_PHOTO_TYPES = /^image\/(jpeg|png|webp)$/;

/** More room for a project: what can be bought. Prices are in naira. */
export type GalleryPack = { key: string; photos: number; price: number; months: number };
export type GalleryPacks = { packs: GalleryPack[]; freePhotos: number; months: number; enabled: boolean };

export const fetchGalleryPacks = () => call<{ data: GalleryPacks }>("/api/me/site/gallery-packs").then((r) => r.data);
/** Starts the payment: send the person to the returned address. */
export const buyGalleryPack = (id: number, pack: string) => call<{ data: { url: string; reference: string } }>(`/api/me/site/galleries/${id}/packs`, json("POST", { pack })).then((r) => r.data);
/** Back from paying: confirms it. `paid` is false while Paystack has not told us yet. */
export const checkGalleryPack = (reference: string) => call<{ data: { status: string; paid: boolean; gallery: Gallery | null } }>(`/api/me/site/gallery-packs/${reference}/check`, json("POST", {})).then((r) => r.data);

export const fetchGalleries = () => call<{ data: Gallery[] }>("/api/me/site/galleries").then((r) => r.data);
export const addGallery = (input: GalleryInput) => call<{ data: Gallery }>("/api/me/site/galleries", json("POST", input)).then((r) => r.data);
export const saveGallery = (id: number, input: GalleryInput) => call<{ data: Gallery }>(`/api/me/site/galleries/${id}`, json("PATCH", input)).then((r) => r.data);
export const deleteGallery = (id: number) => call<unknown>(`/api/me/site/galleries/${id}`, json("DELETE"));
export const deleteGalleryPhoto = (id: number, photoId: number) => call<{ data: Gallery }>(`/api/me/site/galleries/${id}/photos/${photoId}`, json("DELETE")).then((r) => r.data);

/**
 * Sends one picture. Uses XMLHttpRequest rather than fetch because fetch cannot report how much
 * of an upload has been sent, and the photographer wants to see a progress bar.
 */
export function uploadGalleryPhoto(id: number, file: File, onProgress: (fraction: number) => void): Promise<UploadedPhoto> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/me/site/galleries/${id}/photos`);
    xhr.setRequestHeader("Accept", "application/json");
    for (const [name, value] of Object.entries(siteHeaders())) xhr.setRequestHeader(name, value);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    xhr.onerror = () => reject(new SiteError("No internet connection. Please try again."));
    xhr.onload = () => {
      let body: unknown = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // Not JSON (for example a 413 page from the web server): the status below says what happened.
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(camelKeys<{ data: UploadedPhoto }>(body).data);
        return;
      }
      const parsed = (body && typeof body === "object" ? body : {}) as { message?: string; errors?: Record<string, string[]> };
      const errors = parsed.errors ?? {};
      reject(new SiteError(Object.values(errors)[0]?.[0] ?? parsed.message ?? "That picture could not be saved.", xhr.status, errors));
    };
    xhr.onabort = () => reject(new SiteError("The upload was cancelled."));

    const form = new FormData();
    form.append("photo", file);
    xhr.send(form);
  });
}
