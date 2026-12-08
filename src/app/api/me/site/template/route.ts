import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/template : move the website to another design. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/template", { method: "POST", body: await request.text() });
}
