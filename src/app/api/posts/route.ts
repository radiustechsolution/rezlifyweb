import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/posts : multipart { body?, photos[]?, as?, trade?, state?, city? } */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/posts", { method: "POST", body: await request.formData() });
}
