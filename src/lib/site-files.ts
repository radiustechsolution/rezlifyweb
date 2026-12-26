import { siteHeaders } from "./site-current";

/** A PDF goes up in one piece, so it has to stay small. The server has the same limit. */
export const MAX_PDF_BYTES = 3 * 1024 * 1024;

export const sizeWords = (bytes: number): string => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Sends one PDF for the website and gives back the address it can be downloaded from. */
export async function uploadSiteFile(file: File): Promise<{ url: string; size: number }> {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") throw new Error("Choose a PDF file. For other kinds of file, paste a link instead.");
  if (file.size > MAX_PDF_BYTES) throw new Error("A PDF can be up to 3 MB. For a bigger one, paste a link instead.");
  let res: Response;
  try {
    res = await fetch("/api/me/site/files", { method: "POST", body: file, headers: { Accept: "application/json", "Content-Type": "application/pdf", ...siteHeaders() }, cache: "no-store" });
  } catch {
    throw new Error("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new Error(Object.values(errors)[0]?.[0] ?? body?.message ?? "The file could not be saved. Please try again.");
  }
  return body.data as { url: string; size: number };
}
