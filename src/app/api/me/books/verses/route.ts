import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/books/verses : fill in and check the Bible verses in pasted text. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/books/verses", { method: "POST", body: await request.text() });
}
