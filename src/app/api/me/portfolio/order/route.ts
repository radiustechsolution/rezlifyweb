import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/portfolio/order { ids[] } : the order projects show in. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/portfolio/order", { method: "POST", body: await request.text() });
}
