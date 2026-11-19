import type { NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

const FILTERS = ["state", "city", "trade", "from", "cursor"];

/** GET /api/feed?state=&city=&trade=&from=business|people&cursor= : newest posts first. */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of FILTERS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value.slice(0, key === "cursor" ? 400 : 80));
  }
  return publicGet(request, `/feed?${params}`);
}
