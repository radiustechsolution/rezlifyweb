import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";
import { clearTokenCookie } from "@/lib/server/token-cookie";

/** DELETE /api/me { password? | confirm } : close the account, then sign this browser out. */
export async function DELETE(request: NextRequest) {
  const res = await forwardToLaravel(request, "/me", { method: "DELETE", body: await request.text() });
  if (res.ok) await clearTokenCookie();
  return res;
}
