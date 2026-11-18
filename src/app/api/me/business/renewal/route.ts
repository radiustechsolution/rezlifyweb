import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/business/renewal: "I've paid by transfer", so an admin can confirm and renew. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/business/renewal", { method: "POST", body: await request.text() });
}
