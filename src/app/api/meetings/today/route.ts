import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/meetings/today : can I start a meeting today? */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/meetings/today", { method: "GET" });
}
