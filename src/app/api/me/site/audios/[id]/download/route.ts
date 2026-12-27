import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE, clientIp } from "@/lib/server/laravel";
import { teamHeaders } from "@/lib/server/team";

type Ctx = { params: Promise<{ id: string }> };

/** A long recording can take a while to send. */
export const maxDuration = 300;

/**
 * GET /api/me/site/audios/{id}/download?file=play|original : the recording as a download, for its owner.
 * Passed through as it arrives, so the download starts at once and nothing is held in memory.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "Please sign in to continue." }, { status: 401 });

  const file = request.nextUrl.searchParams.get("file") === "original" ? "original" : "play";
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: "*/*", ...(await teamHeaders()) };
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/me/site/audios/${id}/download?file=${file}`, { headers, cache: "no-store", signal: request.signal });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ message: data?.message ?? "That file can't be downloaded." }, { status: res.status });
  }

  const out = new Headers({ "Cache-Control": "private, no-store", "X-Accel-Buffering": "no" });
  for (const name of ["content-type", "content-disposition", "content-length"]) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(res.body, { status: 200, headers: out });
}
