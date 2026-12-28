import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/lib/server/laravel";

/** The events and forms a website shows: only what anyone with their link may see. */
export async function GET(request: NextRequest) {
  const slugs = (request.nextUrl.searchParams.get("slugs") ?? "").split(",").filter((s) => /^[a-z0-9-]{3,90}$/.test(s)).slice(0, 12);
  // A website can ask for all its owner's upcoming events instead of naming them.
  const site = request.nextUrl.searchParams.get("site") ?? "";
  const query = /^[a-z0-9-]{3,90}$/.test(site) ? `site=${site}` : slugs.length ? `slugs=${slugs.join(",")}` : "";
  if (!query) return NextResponse.json({ data: [] });
  try {
    // Kept for half a minute, so a busy website doesn't ask the server again for every visitor.
    const res = await fetch(`${API_URL}/signup-cards?${query}`, { headers: { Accept: "application/json" }, next: { revalidate: 30 } });
    const data = await res.json().catch(() => ({ data: [] }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server. Check your internet and try again." }, { status: 503 });
  }
}
