import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/publish : what visitors see becomes what is being edited. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/publish", { method: "POST" });
}
