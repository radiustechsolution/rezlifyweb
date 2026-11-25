import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/requests?status=&page= : requests from the owner's website form. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/site/requests${request.nextUrl.search}`, { method: "GET" });
}
