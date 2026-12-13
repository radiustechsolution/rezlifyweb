import type { NextRequest } from "next/server";
import { badToken, fetchPublicBook, notFound, passJson } from "@/lib/server/public-book";

/** GET /api/read/{token} : what anyone with the link may see before a PIN. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  return passJson(await fetchPublicBook(request, `/public/books/${token}`, null));
}
