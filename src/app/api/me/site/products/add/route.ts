import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/products/add : put some of the owner's products on this website. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/products/add", { method: "POST", body: await request.text() });
}
