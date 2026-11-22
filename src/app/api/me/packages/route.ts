import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/packages : the owner's packages. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/packages", { method: "GET" });
}

/** POST /api/me/packages : add a package. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/packages", { method: "POST", body: await request.text() });
}
