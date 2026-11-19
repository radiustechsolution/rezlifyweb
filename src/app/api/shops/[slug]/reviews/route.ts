import { NextResponse, type NextRequest } from "next/server";
import { clientIp, laravel } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/shops/{slug}/reviews?page= : what customers said about an artisan's work. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const page = request.nextUrl.searchParams.get("page");
  try {
    const res = await laravel(`/shops/${slug}/reviews${page && /^\d{1,4}$/.test(page) ? `?page=${page}` : ""}`, { ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
