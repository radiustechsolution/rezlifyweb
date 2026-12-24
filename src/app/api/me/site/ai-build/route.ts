import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** Planning a website and fetching its photos takes a while. */
export const maxDuration = 60;

/** POST /api/me/site/ai-build : a new draft website from a description. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/ai-build", { method: "POST", body: await request.text() });
}
