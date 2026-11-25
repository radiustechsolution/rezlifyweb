import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

// Writing a whole website can take the AI up to a minute.
export const maxDuration = 60;

/** POST /api/me/site/write { answers, parts? } : drafts the website's words with AI. Nothing is saved. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/write", { method: "POST", body: await request.text() });
}
