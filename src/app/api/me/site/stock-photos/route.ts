import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/stock-photos?q=&page= : one page of free photos */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  const q = request.nextUrl.searchParams.get("q")?.trim().slice(0, 60);
  const page = request.nextUrl.searchParams.get("page");
  if (q) params.set("q", q);
  if (page && /^\d{1,2}$/.test(page)) params.set("page", page);
  const query = params.toString();
  return forwardToLaravel(request, `/me/site/stock-photos${query ? `?${query}` : ""}`, { method: "GET" });
}
