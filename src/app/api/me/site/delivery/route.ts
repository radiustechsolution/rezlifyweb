import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/delivery : the delivery rules. PUT replaces them. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/delivery", { method: "GET" });
}

export async function PUT(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/delivery", { method: "PUT", body: await request.text() });
}
