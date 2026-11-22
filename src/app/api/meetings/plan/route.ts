import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/meetings/plan { title?, scheduled_for? } : a meeting link for later, or scheduled. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/meetings/plan", { method: "POST", body: await request.text() });
}
