import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/money : your own transaction history, filtered and a page at a time. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/money${request.nextUrl.search}`, { method: "GET" });
}
