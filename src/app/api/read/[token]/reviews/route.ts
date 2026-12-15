import { NextResponse, type NextRequest } from "next/server";
import { badToken, fetchPublicBook, notFound, passJson, unreachable } from "@/lib/server/public-book";
import { API_URL, clientIp } from "@/lib/server/laravel";

const pinOf = (request: NextRequest) => {
  const pin = request.headers.get("x-book-pin");
  return pin && /^\d{1,8}$/.test(pin) ? pin : null;
};

/** GET /api/read/{token}/reviews : the average and the latest reviews. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  return passJson(await fetchPublicBook(request, `/public/books/${token}/reviews`, pinOf(request)));
}

/** POST /api/read/{token}/reviews : leave a review. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (badToken(token)) return notFound();
  const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json" };
  const pin = pinOf(request);
  if (pin) headers["X-Book-Pin"] = pin;
  const reader = request.headers.get("x-reader");
  if (reader && /^[A-Za-z0-9_-]{16,64}$/.test(reader)) headers["X-Reader"] = reader;
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}/public/books/${token}/reviews`, { method: "POST", headers, body: await request.text(), cache: "no-store", signal: request.signal });
  } catch {
    return unreachable();
  }
  const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
  return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
}
