import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/products/bulk : one change (hide, show, delete, move to top, set category…) for many products. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/products/bulk", { method: "POST", body: await request.text() });
}
