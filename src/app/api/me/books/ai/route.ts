import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/books/ai : start a book from an idea and let the AI plan it. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/books/ai", { method: "POST", body: await request.text() });
}
