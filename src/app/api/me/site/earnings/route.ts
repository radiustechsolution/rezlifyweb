import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/earnings : money from website orders paid online. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/earnings", { method: "GET" });
}
