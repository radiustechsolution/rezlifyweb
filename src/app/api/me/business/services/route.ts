import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/business/services : an approved business adds services (becomes an artisan too). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/business/services", { method: "POST", body: await request.formData() });
}
