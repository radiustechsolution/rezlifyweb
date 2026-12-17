import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/server/laravel";

const HOSTS = new Set(["api.rezlify.com", "cdn.rezlify.com", "localhost", "127.0.0.1"]);

/**
 * GET /api/cover-photo?u=<address of a picture on Rezlify's own storage> : lets the cover maker draw a stock photo
 * on its canvas, which a browser refuses to do for a picture from another address. Signed-in people only, passed
 * straight through and never stored.
 */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  if (!jar.get(TOKEN_COOKIE)?.value) return NextResponse.json({ message: "Please sign in to continue." }, { status: 401 });

  let target: URL;
  try {
    target = new URL(request.nextUrl.searchParams.get("u") ?? "");
  } catch {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }
  const local = target.hostname === "localhost" || target.hostname === "127.0.0.1";
  const allowed = HOSTS.has(target.hostname) && (local ? target.protocol === "http:" : target.protocol === "https:") && target.pathname.startsWith("/storage/");
  if (!allowed && !(target.hostname === "cdn.rezlify.com" && target.protocol === "https:")) return NextResponse.json({ message: "Not found." }, { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetch(target, { cache: "no-store", signal: request.signal });
  } catch {
    return NextResponse.json({ message: "We could not load that photo." }, { status: 502 });
  }
  const type = upstream.headers.get("content-type") ?? "";
  if (!upstream.ok || !type.startsWith("image/")) return NextResponse.json({ message: "We could not load that photo." }, { status: 502 });

  const out = new Headers({ "Cache-Control": "private, max-age=3600", "Content-Type": type });
  const length = upstream.headers.get("content-length");
  if (length) out.set("Content-Length", length);
  return new Response(upstream.body, { status: 200, headers: out });
}
