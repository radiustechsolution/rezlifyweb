import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/products : the owner's products. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/site/products${request.nextUrl.search}`, { method: "GET" });
}

/** POST /api/me/site/products : add a product. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/products", { method: "POST", body: await request.text() });
}
