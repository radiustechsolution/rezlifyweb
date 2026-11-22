import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/packages/order { ids[] } : the order packages show in. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/packages/order", { method: "POST", body: await request.text() });
}
