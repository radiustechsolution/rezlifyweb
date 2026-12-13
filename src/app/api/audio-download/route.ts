import type { NextRequest } from "next/server";
import { fetchPublicBook, notFound, passFile } from "@/lib/server/public-book";

/** Sending a long recording can take a little while. */
export const maxDuration = 120;

/** GET /api/audio-download?url=…&name=… : a message from a church website, as a file to keep. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url") ?? "";
  const name = request.nextUrl.searchParams.get("name") ?? "";
  if (!/^https?:\/\//i.test(url) || url.length > 600) return notFound();
  const query = new URLSearchParams({ url, name: name.slice(0, 160) });
  return passFile(await fetchPublicBook(request, `/audio-download?${query}`, null, "audio/*, application/json"), "private, no-store");
}
