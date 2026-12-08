import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/pages : add a page. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/pages", { method: "POST", body: await request.text() });
}
