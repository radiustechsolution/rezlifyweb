import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/gallery-packs : the packs of room for a project, with their prices. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/gallery-packs", { method: "GET" });
}
