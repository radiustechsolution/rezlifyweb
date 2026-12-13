import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/stock-photos/use { id } : copies one free photo to the site's storage → { data: { url } } */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/stock-photos/use", { method: "POST", body: await request.text() });
}
