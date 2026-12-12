import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/card-fee : who pays the card charge on online orders. PUT changes it. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/card-fee", { method: "GET" });
}

export async function PUT(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/card-fee", { method: "PUT", body: await request.text() });
}
