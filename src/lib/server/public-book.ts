import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp } from "./laravel";

/**
 * A call to the API for the public book reader: no sign-in, but the visitor's real address is passed on
 * so each reader is rate-limited separately. pin: the book's PIN, if the visitor typed one.
 */
export async function fetchPublicBook(request: NextRequest, path: string, pin: string | null, accept = "application/json"): Promise<Response | null> {
  const headers: Record<string, string> = { Accept: accept };
  if (pin) headers["X-Book-Pin"] = pin;
  const reader = request.headers.get("x-reader");
  if (reader && /^[A-Za-z0-9_-]{16,64}$/.test(reader)) headers["X-Reader"] = reader;
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  try {
    return await fetch(`${API_URL}${path}`, { headers, cache: "no-store", signal: request.signal });
  } catch {
    return null;
  }
}

export const badToken = (token: string) => !/^[a-z0-9]{10}$/.test(token);

export const notFound = () => NextResponse.json({ message: "This book is not here." }, { status: 404 });

export const unreachable = () => NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });

/** Passes a JSON answer through. */
export async function passJson(res: Response | null): Promise<NextResponse> {
  if (!res) return unreachable();
  const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
  return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
}

/** Passes a file through, or the error. */
export async function passFile(res: Response | null, cache: string): Promise<Response> {
  if (!res) return unreachable();
  if (!res.ok) return passJson(res);
  const out = new Headers({ "Cache-Control": cache });
  for (const name of ["content-type", "content-disposition", "content-length"]) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(res.body, { status: 200, headers: out });
}
