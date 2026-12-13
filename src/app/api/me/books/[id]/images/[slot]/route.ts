import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE, clientIp } from "@/lib/server/laravel";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; slot: string }> };

const ok = (id: string, slot: string) => /^\d{1,12}$/.test(id) && ["photo", "photoalt", "bg", "coverprint", "backprint"].includes(slot);
const missing = () => NextResponse.json({ message: "Not found." }, { status: 404 });

/** PUT /api/me/books/{id}/images/{slot} : keep one cover picture (a picture up to 3 MB, sent as text). */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id, slot } = await params;
  return ok(id, slot) ? forwardToLaravel(request, `/me/books/${id}/images/${slot}`, { method: "PUT", body: await request.text() }) : missing();
}

/** GET /api/me/books/{id}/images/{slot} : the picture itself, for its owner. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id, slot } = await params;
  if (!ok(id, slot)) return missing();
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "Please sign in to continue." }, { status: 401 });

  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: "*/*" };
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}/me/books/${id}/images/${slot}`, { headers, cache: "no-store" });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
  if (!res.ok) return NextResponse.json({ message: "That picture is not here." }, { status: res.status });

  const out = new Headers({ "Cache-Control": "private, max-age=31536000, immutable" });
  const type = res.headers.get("content-type");
  if (type) out.set("content-type", type);
  return new Response(res.body, { status: 200, headers: out });
}
