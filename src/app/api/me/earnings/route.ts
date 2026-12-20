import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/earnings : website orders and book sales added together. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/earnings", { method: "GET" });
}
