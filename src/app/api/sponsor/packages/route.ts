import { NextResponse, type NextRequest } from "next/server";
import { clientIp, laravel } from "@/lib/server/laravel";

/** GET /api/sponsor/packages: what sponsoring an ad costs. Open to visitors who aren't signed in. */
export async function GET(request: NextRequest) {
  try {
    const res = await laravel("/sponsor/packages", { token: null, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
