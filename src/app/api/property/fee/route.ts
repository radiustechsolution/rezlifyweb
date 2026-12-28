import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/property/fee: what posting a property costs. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/property/fee", { method: "GET" });
}
