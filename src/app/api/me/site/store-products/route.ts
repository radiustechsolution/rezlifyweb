import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/store-products : a slice of the visible products, for the editor's preview. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/site/store-products${request.nextUrl.search}`, { method: "GET" });
}
