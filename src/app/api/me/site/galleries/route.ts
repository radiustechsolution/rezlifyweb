import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site/galleries : the photographer's projects. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/galleries", { method: "GET" });
}

/** POST /api/me/site/galleries : start a project. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/galleries", { method: "POST", body: await request.text() });
}
