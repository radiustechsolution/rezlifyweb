import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/ai-fill : AI writes the website's empty parts from a description of the business. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/ai-fill", { method: "POST", body: await request.text() });
}
