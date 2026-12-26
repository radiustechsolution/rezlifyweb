import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/files : one PDF (at most 3 MB), as the raw body → { data: { url, size } } */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/files", { method: "POST", body: await request.arrayBuffer() });
}
