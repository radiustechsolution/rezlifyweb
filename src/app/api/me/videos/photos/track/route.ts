import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/videos/photos/track : tells the photo service that a photo was used. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/videos/photos/track", { method: "POST", body: await request.text() });
}
