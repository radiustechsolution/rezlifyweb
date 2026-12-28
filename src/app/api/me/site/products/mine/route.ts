import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/products/mine : everything the owner has, to pick from for this website. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/site/products/mine${request.nextUrl.search}`, { method: "GET" });
}
