import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/portfolio : the owner's projects. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/portfolio", { method: "GET" });
}

/** POST /api/me/portfolio : add a project (multipart, with photos). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/portfolio", { method: "POST", body: await request.formData() });
}
