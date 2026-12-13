import type { NextRequest } from "next/server";
import { badToken, fetchPublicBook, notFound, passJson } from "@/lib/server/public-book";

/** GET /api/read/{token}/content : the book itself, with its PIN in the X-Book-Pin header when it has one. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  const pin = request.headers.get("x-book-pin");
  return passJson(await fetchPublicBook(request, `/public/books/${token}/content`, pin && /^\d{1,8}$/.test(pin) ? pin : null));
}
