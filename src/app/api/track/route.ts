import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE } from "@/lib/server/laravel";

export const maxDuration = 10;

/** Robots and link previews are not visitors. */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse|headless|python-requests|curl|wget/i;

/** POST /api/track : passes one page visit on to Laravel (with the sign-in token if there is one, and the visitor's country). Always answers 204. */
export async function POST(request: NextRequest) {
  const done = () => new NextResponse(null, { status: 204 });
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return done();

  let input: Record<string, unknown>;
  try {
    input = (await request.json()) as Record<string, unknown>;
  } catch {
    return done();
  }

  const body = {
    host: input.host,
    path: input.path,
    visitor: input.visitor,
    referrer: typeof input.referrer === "string" && input.referrer ? input.referrer : undefined,
    width: typeof input.width === "number" ? Math.round(input.width) : undefined,
    country: request.headers.get("x-vercel-ip-country") || undefined,
  };

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    await fetch(`${API_URL}/track`, { method: "POST", headers, body: JSON.stringify(body), cache: "no-store" });
  } catch {
    // Counting a visit must never get in the way of the page.
  }
  return done();
}
