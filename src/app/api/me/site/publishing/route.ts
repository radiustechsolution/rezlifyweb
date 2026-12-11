import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/publishing : the price to keep a website online, and where each of the owner's websites stands. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/publishing", { method: "GET" });
}
