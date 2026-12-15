import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/server/laravel";

/**
 * GET /api/video-photo?u=<address of an Unsplash photo> : a fallback for when a browser will not draw a photo from its own address.
 * The photo is passed straight through and never stored. Signed-in people only, and only Unsplash's own image address.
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
  if (target.protocol !== "https:" || target.hostname !== "images.unsplash.com") return NextResponse.json({ message: "Not found." }, { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetch(target, { cache: "no-store", signal: request.signal });
  } catch {
    return NextResponse.json({ message: "We could not load that photo." }, { status: 502 });
  }
  if (!upstream.ok) return NextResponse.json({ message: "We could not load that photo." }, { status: 502 });

  const out = new Headers({ "Cache-Control": "private, max-age=3600" });
  for (const name of ["content-type", "content-length"]) {
    const v = upstream.headers.get(name);
    if (v) out.set(name, v);
  }
  return new Response(upstream.body, { status: 200, headers: out });
}
