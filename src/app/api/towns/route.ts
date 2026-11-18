import { NextResponse, type NextRequest } from "next/server";
import { laravel } from "@/lib/server/laravel";
import { forwardToLaravel } from "@/lib/server/proxy";

/**
 * GET /api/towns?state=ondo : the approved towns for one state, straight from the API.
 * The website ships with the main list built in; this adds towns staff approved since.
 */
export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") ?? "";
  if (!/^[a-z-]{2,40}$/.test(state)) return NextResponse.json({ towns: [] }, { status: 400 });

  try {
    const res = await laravel("/catalog/locations");
    if (!res.ok) throw new Error();
    const body = (await res.json()) as { data: { slug: string; cities: { name: string }[] }[] };
    const towns = body.data.find((s) => s.slug === state)?.cities.map((c) => c.name) ?? [];
    return NextResponse.json({ towns }, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return NextResponse.json({ towns: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}

/** POST /api/towns { state, name } : "My town isn't listed" (signed in). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/towns", { method: "POST", body: await request.text() });
}
