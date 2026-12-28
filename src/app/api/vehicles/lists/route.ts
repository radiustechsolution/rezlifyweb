import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/vehicles/lists: the makes, models and parts to pick from. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/vehicles/lists", { method: "GET" });
}
