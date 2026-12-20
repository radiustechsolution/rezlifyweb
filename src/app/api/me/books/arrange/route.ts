import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** The AI can take a while on a long book. */
export const maxDuration = 60;

/** POST /api/me/books/arrange : find the chapters in a book that is already written. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/books/arrange", { method: "POST", body: await request.text() });
}
