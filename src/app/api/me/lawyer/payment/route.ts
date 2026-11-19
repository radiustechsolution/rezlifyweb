import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/lawyer/payment { payer_name?, note? } : "I've paid" for a listing. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/lawyer/payment", { method: "POST", body: await request.text() });
}
