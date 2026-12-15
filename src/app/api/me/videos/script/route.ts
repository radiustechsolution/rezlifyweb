import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/videos/script { kind, prompt, length } : the scenes of a short video, written by the AI. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/videos/script", { method: "POST", body: await request.text() });
}
