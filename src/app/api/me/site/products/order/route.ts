import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/products/order : { ids[] } */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/products/order", { method: "POST", body: await request.text() });
}
