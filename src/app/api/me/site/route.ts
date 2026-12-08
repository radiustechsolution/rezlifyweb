import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site : the website being edited. POST starts one. PATCH changes its look and details. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site", { method: "GET" });
}

export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site", { method: "POST", body: await request.text() });
}

export async function PATCH(request: NextRequest) {
  return forwardToLaravel(request, "/me/site", { method: "PATCH", body: await request.text() });
}
