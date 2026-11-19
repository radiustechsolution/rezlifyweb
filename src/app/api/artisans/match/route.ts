import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/artisans/match { text }: "Describe your problem". The trades that fit, and a clear request. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/artisans/match", { method: "POST", body: await request.text() });
}
