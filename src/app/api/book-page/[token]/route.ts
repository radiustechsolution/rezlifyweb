import { NextResponse, type NextRequest } from "next/server";
import { excerpt } from "@/lib/server/book-excerpt";
import { badToken } from "@/lib/server/public-book";
import { callPublic } from "@/lib/server/public-sale";

const open = { "Access-Control-Allow-Origin": "*" };

/**
 * GET /api/book-page/{token} : what a book's own page on an author's website shows from the book itself: its rating,
 * its chapter titles, and a short first page. Only what anyone with the book's link can already see.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const none = { page: null };
  if (badToken(token)) return NextResponse.json(none, { status: 404, headers: open });

  const [info, content] = await Promise.all([callPublic(request, `/public/books/${token}`), callPublic(request, `/public/books/${token}/content`)]);

  const meta = info && info.ok ? ((await info.json().catch(() => null)) as { data?: { rating?: unknown; rating_count?: unknown } } | null) : null;
  const rating = typeof meta?.data?.rating === "number" ? meta.data.rating : null;
  const ratingCount = Number(meta?.data?.rating_count ?? 0) || 0;

  const body = content && content.ok ? ((await content.json().catch(() => null)) as { data?: { chapters?: { title?: unknown; body?: unknown }[]; total_chapters?: unknown } } | null) : null;
  const list = Array.isArray(body?.data?.chapters) ? body!.data!.chapters! : [];
  const chapters = list.map((c) => ({ title: typeof c?.title === "string" ? c.title : "", free: typeof c?.body === "string" && c.body.trim().length > 0 }));
  const totalChapters = Math.max(Number(body?.data?.total_chapters ?? 0) || 0, chapters.length);
  const firstChapter = list.find((c) => typeof c?.body === "string" && (c.body as string).trim().length > 0);
  const ex = firstChapter ? excerpt(firstChapter.body as string) : null;
  const first = ex && ex.paragraphs.length ? { chapter: typeof firstChapter!.title === "string" ? firstChapter!.title : "", paragraphs: ex.paragraphs, more: ex.more } : null;

  if (rating == null && chapters.length === 0 && !first) return NextResponse.json(none, { headers: { ...open, "Cache-Control": "public, s-maxage=60" } });
  return NextResponse.json({ page: { rating, ratingCount, totalChapters, chapters, first } }, { headers: { ...open, "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
}
