import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/meetings/upcoming : your meetings made ahead that can still be used. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/meetings/upcoming", { method: "GET" });
}
