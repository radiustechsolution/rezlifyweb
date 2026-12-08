import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/template/undo : back to the design before the last change. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/template/undo", { method: "POST" });
}
