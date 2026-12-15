import { call, SiteError } from "@/lib/site-builder";
import type { BookChapter, BookSettings, DesignKey } from "@/lib/book-pages";

/** What anyone with the link sees before a PIN. */
export type PublicMeta = { title: string; subtitle: string | null; author: string | null; hasPin: boolean; reads: number; madeWithAi?: boolean; rating: number | null; ratingCount: number; hasCover: boolean; allowPdf: boolean; freeChapters?: number | null; totalChapters?: number; updatedAt: string };

/** The book itself. */
export type PublicBook = { title: string; subtitle: string | null; author: string | null; design: DesignKey; settings: BookSettings; chapters: BookChapter[]; hasCover: boolean; allowPdf: boolean; locked?: boolean; totalChapters?: number; updatedAt: string };

/** A random id kept in this browser, so the same person opening the book again is counted once. */
export function readerHeader(): Record<string, string> {
  try {
    let id = window.localStorage.getItem("rz_reader");
    if (!id || !/^[A-Za-z0-9_-]{16,64}$/.test(id)) {
      const bytes = new Uint8Array(18);
      window.crypto.getRandomValues(bytes);
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      window.localStorage.setItem("rz_reader", id);
    }
    return { "X-Reader": id };
  } catch {
    return {};
  }
}

/** "Read by 12 people", or nothing when no one has yet. */
export const readsText = (n?: number | null) => (n && n > 0 ? `Read by ${n.toLocaleString()} ${n === 1 ? "person" : "people"}` : null);

export const fetchPublicMeta = (token: string) => call<{ data: PublicMeta }>(`/api/read/${token}`).then((r) => r.data);

export const fetchPublicContent = (token: string, pin: string) =>
  call<{ data: PublicBook }>(`/api/read/${token}/content`, { headers: { ...(pin ? { "X-Book-Pin": pin } : {}), ...readerHeader() } }).then((r) => r.data);

/** Fetches the PDF and hands it to the browser as a download. */
export async function downloadPublicPdf(token: string, pin: string, name: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`/api/read/${token}/pdf`, { headers: pin ? { "X-Book-Pin": pin } : {}, cache: "no-store" });
  } catch {
    throw new SiteError("No internet connection. Please try again.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new SiteError(body?.message ?? "The PDF can't be downloaded.", res.status);
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name.replace(/[^\p{L}\p{N} ._-]+/gu, "").trim() || "book"}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}


