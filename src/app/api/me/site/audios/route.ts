import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/audios : the person's audio library. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/audios", { method: "GET" });
}
