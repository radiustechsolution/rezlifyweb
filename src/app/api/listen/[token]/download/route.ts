import type { NextRequest } from "next/server";
import { badToken, fetchPublicBook, notFound, passFile } from "@/lib/server/public-book";

/** Sending a long recording can take a little while. */
export const maxDuration = 120;

/** GET /api/listen/{token}/download : a shared recording, as a file to keep. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  return passFile(await fetchPublicBook(request, `/public/audio/${token}/download`, null, "audio/*, application/json"), "private, no-store");
}
