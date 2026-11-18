import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/listings/improve: "Improve my ad" (JSON). Returns a rewritten title and description; nothing is saved. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/listings/improve", { method: "POST", body: await request.text() });
}
