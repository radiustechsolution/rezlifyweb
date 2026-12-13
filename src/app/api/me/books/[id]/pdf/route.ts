import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE, clientIp } from "@/lib/server/laravel";

/** Making the PDF can take a little while. */
export const maxDuration = 120;

/** GET /api/me/books/{id}/pdf : the book's PDF, for its owner once it is published. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "Please sign in to continue." }, { status: 401 });

  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: "application/pdf, application/json" };
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/me/books/${id}/pdf`, { headers, cache: "no-store", signal: request.signal });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ message: data?.message ?? "The PDF can't be downloaded." }, { status: res.status });
  }

  const out = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of ["content-type", "content-disposition", "content-length"]) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(res.body, { status: 200, headers: out });
}
