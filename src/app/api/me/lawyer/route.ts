import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/lawyer : the owner's lawyer profile, price and how to pay. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/lawyer", { method: "GET" });
}

/** POST /api/me/lawyer : send lawyer details (multipart, with the call-to-bar certificate). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/lawyer", { method: "POST", body: await request.formData() });
}
