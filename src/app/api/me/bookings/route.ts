import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/bookings?page= : my booking requests, as a customer. */
export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("page");
  return forwardToLaravel(request, `/me/bookings${page && /^\d+$/.test(page) ? `?page=${page}` : ""}`, { method: "GET" });
}
