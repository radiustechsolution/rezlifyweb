import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/pages/order : put the pages in order. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/pages/order", { method: "POST", body: await request.text() });
}
