import type { NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

const FILTERS = ["state", "city", "area", "online", "page"];

/** GET /api/lawyers?state=&city=&area=&online=1&page= : the Lawyers directory. */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of FILTERS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value.slice(0, 80));
  }
  return publicGet(request, `/lawyers?${params}`, 60);
}
