import { NextResponse, type NextRequest } from "next/server";
import { accessCookie, GALLERY_TOKEN, galleryHeaders } from "@/lib/server/galleries";
import { API_URL, clientIp } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ token: string }> };

/** A big bundle of originals can take a while to send. */
export const maxDuration = 300;

/**
 * GET /api/galleries/{token}/download-all : every picture in one zip, if the photographer allows downloads.
 * The zip is passed through as it arrives, so the person's download starts at once and nothing is held in memory.
 * Open to anyone with the link (and the PIN, when there is one).
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  if (!GALLERY_TOKEN.test(token)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const access = request.cookies.get(accessCookie(token))?.value;

  let res: Response;
  try {
    // Passing the request's signal on means a download the person cancels stops the work at the API too.
    res = await fetch(`${API_URL}/galleries/${token}/download-all`, { headers: galleryHeaders({ ip: clientIp(request.headers), access }), cache: "no-store", signal: request.signal });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const message = res.status === 429 ? "Too many downloads at once. Please wait a minute and try again." : (data?.message ?? "These pictures can't be downloaded.");
    return NextResponse.json({ message }, { status: res.status });
  }

  const out = new Headers({ "Cache-Control": "private, no-store", "X-Accel-Buffering": "no" });
  for (const name of ["content-type", "content-disposition"]) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(res.body, { status: 200, headers: out });
}
