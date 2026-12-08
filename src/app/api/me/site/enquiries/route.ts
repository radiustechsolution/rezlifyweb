import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/enquiries?status= : messages visitors sent from the website. */
export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status");
  const query = status && /^(new|contacted|won|lost)$/.test(status) ? `?status=${status}` : "";
  return forwardToLaravel(request, `/me/site/enquiries${query}`, { method: "GET" });
}
