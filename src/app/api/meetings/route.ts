import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/meetings { title?, booking_id? } : start a video meeting (or get back your open one). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/meetings", { method: "POST", body: await request.text() });
}
