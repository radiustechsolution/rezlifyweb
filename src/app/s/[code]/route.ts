import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp } from "@/lib/server/laravel";

/** rezlify.com/s/agent2027 → the event or form that has that ending. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const headers: Record<string, string> = { Accept: "application/json" };
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  let slug: unknown = null;
  if (/^[a-z0-9-]{3,40}$/.test(code)) {
    const res = await fetch(`${API_URL}/short/${code}`, { headers, cache: "no-store" }).catch(() => null);
    if (!res || (!res.ok && res.status !== 404)) return new NextResponse("We can't open this link just now. Please try again.", { status: 503 });
    slug = res.ok ? (await res.json())?.slug : null;
  }

  // An unknown ending shows the usual "not found" page. Temporary, because an ending can be changed.
  const to = new URL(typeof slug === "string" && /^[a-z0-9-]+$/.test(slug) ? `/e/${slug}` : "/e/not-found", request.url);
  to.search = request.nextUrl.search;
  return NextResponse.redirect(to, 307);
}
