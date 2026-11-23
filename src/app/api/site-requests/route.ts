import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, clientIp, laravel } from "@/lib/server/laravel";

/** POST /api/site-requests : "Talk to our experts" (signed in or not). */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  try {
    const res = await laravel("/site-requests", { method: "POST", body: body ?? {}, token, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
