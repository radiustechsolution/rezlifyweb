import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** Writing a chapter can take a little while. */
export const maxDuration = 90;

/** POST /api/me/books/chapter-ai : the AI writes or reworks one chapter. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/books/chapter-ai", { method: "POST", body: await request.text() });
}
