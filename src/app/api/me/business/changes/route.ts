import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/business/changes: changes our team checks first (name, address, trades, storefront, CAC). */
export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "That file was too large to send." }, { status: 413 });
  }
  return forwardToLaravel(request, "/me/business/changes", { method: "POST", body: form });
}

/** DELETE /api/me/business/changes: withdraw what's waiting. */
export async function DELETE(request: NextRequest) {
  return forwardToLaravel(request, "/me/business/changes", { method: "DELETE" });
}
