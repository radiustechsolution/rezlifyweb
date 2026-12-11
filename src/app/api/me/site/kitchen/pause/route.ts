import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/kitchen/pause : { paused, message? } stops or restarts orders. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/kitchen/pause", { method: "POST", body: await request.text() });
}
