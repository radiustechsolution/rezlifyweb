import type { NextRequest } from "next/server";
import { badToken, fetchPublicBook, notFound, passFile } from "@/lib/server/public-book";

/** GET /api/read/{token}/cover : the front cover picture. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  return passFile(await fetchPublicBook(request, `/public/books/${token}/cover`, null, "image/*, application/json"), "public, max-age=300");
}
