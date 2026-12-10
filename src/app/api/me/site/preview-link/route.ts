import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET, POST and DELETE /api/me/site/preview-link : the temporary link for showing the draft website to someone. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/preview-link", { method: "GET" });
}

export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/preview-link", { method: "POST", body: await request.text() });
}

export async function DELETE(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/preview-link", { method: "DELETE" });
}
