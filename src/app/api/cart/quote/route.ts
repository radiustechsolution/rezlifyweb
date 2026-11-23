import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, clientIp, laravel } from "@/lib/server/laravel";

/**
 * POST /api/cart/quote { items: [{ listing_id, quantity }] } : a store's cart checked against today's
 * prices and stock. Anyone can ask (the cart lives in the browser); signed in, your own products are flagged.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  try {
    const res = await laravel("/cart/quote", { method: "POST", body: body ?? {}, token, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
