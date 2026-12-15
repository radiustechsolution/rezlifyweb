import { NextResponse, type NextRequest } from "next/server";
import { badToken, fetchPublicBook } from "@/lib/server/public-book";

const open = { "Access-Control-Allow-Origin": "*" };

/**
 * GET /api/book-rating/{token} : the star rating of a shared book, for the book shelf on a church's own website.
 * Only the average and the count, which anyone with the book's link can already see; the website calls it from its own address.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const none = { rating: null, ratingCount: 0 };
  if (badToken(token)) return NextResponse.json(none, { status: 404, headers: open });

  const res = await fetchPublicBook(request, `/public/books/${token}`, null);
  if (!res || !res.ok) return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=60" } });

  const body = (await res.json().catch(() => null)) as { data?: { rating?: unknown; rating_count?: unknown } } | null;
  const rating = typeof body?.data?.rating === "number" ? body.data.rating : null;
  const ratingCount = Number(body?.data?.rating_count ?? 0) || 0;
  return NextResponse.json({ rating, ratingCount }, { headers: { ...open, "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
