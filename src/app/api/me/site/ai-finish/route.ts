import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

export const maxDuration = 60;

/** POST /api/me/site/ai-finish : the words, then the stock pictures, of a website AI has just built. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/ai-finish", { method: "POST", body: await request.text() });
}
