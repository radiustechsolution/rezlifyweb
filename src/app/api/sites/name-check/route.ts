import type { NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

/** GET /api/sites/name-check?name= : is this webpage name free? */
export async function GET(request: NextRequest) {
  const name = (request.nextUrl.searchParams.get("name") ?? "").slice(0, 40);
  return publicGet(request, `/sites/name-check?name=${encodeURIComponent(name)}`);
}
