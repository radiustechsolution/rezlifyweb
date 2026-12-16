import { NextResponse, type NextRequest } from "next/server";
import { badToken } from "@/lib/server/public-book";
import { excerpt } from "@/lib/server/book-excerpt";
import { callPublic } from "@/lib/server/public-sale";

const open = { "Access-Control-Allow-Origin": "*" };
/**
 * GET /api/book-preview/{token} : the first page or so of a book, for the "Look inside" window on an author's website.
 * Only a book anyone with its link can already read, and only a short part of its first chapter.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const none = { preview: null };
  if (badToken(token)) return NextResponse.json(none, { status: 404, headers: open });

  const res = await callPublic(request, `/public/books/${token}/content`);
  if (!res || !res.ok) return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=60" } });

  const body = (await res.json().catch(() => null)) as { data?: { title?: unknown; author?: unknown; chapters?: { title?: unknown; body?: unknown }[]; total_chapters?: unknown } } | null;
  const book = body?.data;
  const first = book?.chapters?.find((c) => typeof c?.body === "string" && (c.body as string).trim().length > 0);
  if (!book || !first) return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=60" } });

  const { paragraphs, more } = excerpt(first.body as string);
  if (!paragraphs.length) return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=60" } });
  return NextResponse.json(
    { preview: { title: typeof book.title === "string" ? book.title : "", author: typeof book.author === "string" ? book.author : null, chapter: typeof first.title === "string" ? first.title : "", paragraphs, more } },
    { headers: { ...open, "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } },
  );
}
