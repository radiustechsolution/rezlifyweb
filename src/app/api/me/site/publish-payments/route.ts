import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/publish-payments : start one payment for one or more websites. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/publish-payments", { method: "POST", body: await request.text() });
}
