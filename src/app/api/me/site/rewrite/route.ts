import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

export const maxDuration = 30;

/** POST /api/me/site/rewrite { text, how, max, where? } : the AI buttons on one piece of text. Nothing is saved. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/rewrite", { method: "POST", body: await request.text() });
}
