import type { NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

/** GET /api/site-requests/options : the choices for the custom website form. */
export async function GET(request: NextRequest) {
  return publicGet(request, "/site-requests/options", 300);
}
