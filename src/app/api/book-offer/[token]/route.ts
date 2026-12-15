import { NextResponse, type NextRequest } from "next/server";
import { badToken } from "@/lib/server/public-book";
import { callPublic } from "@/lib/server/public-sale";

const open = { "Access-Control-Allow-Origin": "*" };

/**
 * GET /api/book-offer/{token} : the discount an author chose to show on their website for a book, for the book shelf there.
 * Only a code the author ticked "Show on my website" for, with its percent and the price it makes. Anyone may see it, because the author made it public.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const none = { offer: null };
  if (badToken(token)) return NextResponse.json(none, { status: 404, headers: open });

  const res = await callPublic(request, `/public/books/${token}/sale`);
  if (!res || !res.ok) return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=30" } });

  const body = (await res.json().catch(() => null)) as { data?: { offer?: { code?: unknown; percent?: unknown; original?: unknown; final?: unknown; ends_on?: unknown } | null } } | null;
  const o = body?.data?.offer;
  if (!o || typeof o.code !== "string" || typeof o.percent !== "number" || typeof o.original !== "number" || typeof o.final !== "number") {
    return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=60" } });
  }
  return NextResponse.json(
    { offer: { code: o.code, percent: o.percent, original: o.original, final: o.final, endsOn: typeof o.ends_on === "string" ? o.ends_on : null } },
    { headers: { ...open, "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } },
  );
}
