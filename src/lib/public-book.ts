import { call, SiteError } from "@/lib/site-builder";
import type { BookChapter, BookSettings, DesignKey } from "@/lib/book-pages";

/** What anyone with the link sees before a PIN. */
export type PublicMeta = { title: string; subtitle: string | null; author: string | null; hasPin: boolean; hasCover: boolean; allowPdf: boolean; updatedAt: string };

/** The book itself. */
export type PublicBook = { title: string; subtitle: string | null; author: string | null; design: DesignKey; settings: BookSettings; chapters: BookChapter[]; hasCover: boolean; allowPdf: boolean; updatedAt: string };

export const fetchPublicMeta = (token: string) => call<{ data: PublicMeta }>(`/api/read/${token}`).then((r) => r.data);

export const fetchPublicContent = (token: string, pin: string) =>
  call<{ data: PublicBook }>(`/api/read/${token}/content`, { headers: pin ? { "X-Book-Pin": pin } : {} }).then((r) => r.data);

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


