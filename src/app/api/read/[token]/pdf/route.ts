import type { NextRequest } from "next/server";
import { badToken, fetchPublicBook, notFound, passFile } from "@/lib/server/public-book";

/** Making the PDF can take a little while. */
export const maxDuration = 120;

/** GET /api/read/{token}/pdf : the PDF, if the author allowed it. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  const pin = request.headers.get("x-book-pin");
  return passFile(await fetchPublicBook(request, `/public/books/${token}/pdf`, pin && /^\d{1,8}$/.test(pin) ? pin : null, "application/pdf, application/json"), "private, no-store");
}
