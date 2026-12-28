import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/sponsor/packages: what sponsoring an ad costs. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/sponsor/packages", { method: "GET" });
}
