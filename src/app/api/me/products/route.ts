import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/products : everything the account sells. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/products${request.nextUrl.search}`, { method: "GET" });
}

/** POST /api/me/products : add a product to the list. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/products", { method: "POST", body: await request.text() });
}
