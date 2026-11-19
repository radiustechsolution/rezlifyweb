import { NextResponse, type NextRequest } from "next/server";
import { clientIp, laravel } from "@/lib/server/laravel";

const FILTERS = ["level", "state", "city", "period"];

/** GET /api/rankings/leaders?level=&state=&city=&period= : the top 3 of every trade. */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of FILTERS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value.slice(0, 80));
  }
  try {
    const res = await laravel(`/rankings/leaders?${params}`, { ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "public, max-age=60" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
