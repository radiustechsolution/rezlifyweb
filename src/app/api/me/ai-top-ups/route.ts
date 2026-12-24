import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/ai-top-ups { feature } : starts a payment for extra AI tries. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/ai-top-ups", { method: "POST", body: await request.text() });
}
