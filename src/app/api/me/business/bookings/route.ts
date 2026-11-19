import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/business/bookings?status=new|upcoming|past&page= : requests to my business. */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  const status = request.nextUrl.searchParams.get("status");
  const page = request.nextUrl.searchParams.get("page");
  if (status && ["new", "upcoming", "past"].includes(status)) params.set("status", status);
  if (page && /^\d+$/.test(page)) params.set("page", page);
  return forwardToLaravel(request, `/me/business/bookings?${params}`, { method: "GET" });
}
