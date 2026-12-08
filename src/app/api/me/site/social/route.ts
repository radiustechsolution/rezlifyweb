import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** PUT /api/me/site/social : the website's social links. */
export async function PUT(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/social", { method: "PUT", body: await request.text() });
}
