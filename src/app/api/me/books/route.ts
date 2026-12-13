import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/books : the person's sermon books. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/books", { method: "GET" });
}

/** POST /api/me/books : start a book. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/books", { method: "POST", body: await request.text() });
}
