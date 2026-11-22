import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/site : my business webpage (null if none yet) and the builder's choices. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site", { method: "GET" });
}

/** POST /api/me/site { name } : start a webpage (the name is held for 12 hours). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site", { method: "POST", body: await request.text() });
}

/** PUT /api/me/site { theme, headline, … } : save the draft. */
export async function PUT(request: NextRequest) {
  return forwardToLaravel(request, "/me/site", { method: "PUT", body: await request.text() });
}
