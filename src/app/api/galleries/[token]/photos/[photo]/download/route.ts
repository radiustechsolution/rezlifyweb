import { NextResponse, type NextRequest } from "next/server";
import { GALLERY_TOKEN } from "@/lib/server/galleries";
import { API_URL, clientIp } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ token: string; photo: string }> };

/**
 * GET /api/galleries/{token}/photos/{photo}/download : saves one picture, if the photographer allows it.
 * Open to anyone with the link, so there is no sign-in. The file is passed straight through, never held in memory.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { token, photo } = await params;
  if (!GALLERY_TOKEN.test(token) || !/^\d{1,12}$/.test(photo)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const headers: Record<string, string> = { Accept: "application/json" };
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/galleries/${token}/photos/${photo}/download`, { headers, cache: "no-store" });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ message: data?.message ?? "That picture can't be downloaded." }, { status: res.status });
  }

  const out = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of ["content-type", "content-disposition", "content-length"]) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(res.body, { status: 200, headers: out });
}
