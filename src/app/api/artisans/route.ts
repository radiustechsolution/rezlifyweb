import { NextResponse, type NextRequest } from "next/server";
import { clientIp, laravel } from "@/lib/server/laravel";

const FILTERS = ["trade", "lat", "lng", "state", "city", "page", "online"];

/** GET /api/artisans?trade=barber&lat=&lng= | &state=&city= : artisans for a trade, closest first. */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of FILTERS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value.slice(0, 80));
  }
  try {
    const res = await laravel(`/artisans?${params}`, { ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
