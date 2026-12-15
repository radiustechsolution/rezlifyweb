import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/server/laravel";

/**
 * GET /api/video-clip?u=<address of a Pixabay clip> : passes one stock clip through from our own address.
 * The video maker draws clips onto a picture to record them, and a browser only allows that for files from the same address.
 * Only signed-in people may use it, and only for Pixabay's own video files.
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
  if (target.protocol !== "https:" || target.hostname !== "cdn.pixabay.com" || !/^\/(video|vimeo)\//.test(target.pathname)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const headers: Record<string, string> = {};
  const range = request.headers.get("range");
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.Range = range;

  let upstream: Response;
  try {
    upstream = await fetch(target, { headers, cache: "no-store", signal: request.signal });
  } catch {
    return NextResponse.json({ message: "We could not load that clip." }, { status: 502 });
  }
  if (!upstream.ok && upstream.status !== 206) return NextResponse.json({ message: "We could not load that clip." }, { status: 502 });

  const out = new Headers({ "Cache-Control": "private, max-age=3600", "Accept-Ranges": "bytes" });
  for (const name of ["content-type", "content-length", "content-range"]) {
    const v = upstream.headers.get(name);
    if (v) out.set(name, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
