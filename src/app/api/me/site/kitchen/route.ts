import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/kitchen : opening hours, pause and minimum order. PUT replaces them. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/kitchen", { method: "GET" });
}

export async function PUT(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/kitchen", { method: "PUT", body: await request.text() });
}
