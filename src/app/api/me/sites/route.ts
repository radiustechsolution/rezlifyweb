import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/sites : every website this business has, and whether it can make another (up to five). */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/sites", { method: "GET" });
}
