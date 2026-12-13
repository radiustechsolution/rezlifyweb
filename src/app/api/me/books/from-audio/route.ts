import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/books/from-audio : start a book from a recording in the audio library. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/books/from-audio", { method: "POST", body: await request.text() });
}
