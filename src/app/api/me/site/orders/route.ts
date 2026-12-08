import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/orders?status=&page= : the website's orders. */
export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status");
  const page = request.nextUrl.searchParams.get("page");
  const query = new URLSearchParams();
  if (status && /^[a-z]{3,12}$/.test(status)) query.set("status", status);
  if (page && /^\d{1,5}$/.test(page)) query.set("page", page);
  const qs = query.toString();
  return forwardToLaravel(request, `/me/site/orders${qs ? `?${qs}` : ""}`, { method: "GET" });
}
