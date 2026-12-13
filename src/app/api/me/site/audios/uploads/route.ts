import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/audios/uploads : starts an upload (name, size). Answers with how many pieces to send. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/audios/uploads", { method: "POST", body: await request.text() });
}
