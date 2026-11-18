import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; action: string }> };

/** POST /api/admin/towns/{id}/approve | merge | remove (remove is a DELETE on the API). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id, action } = await params;
  if (!/^\d+$/.test(id) || !["approve", "merge", "remove"].includes(action)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }
  if (action === "remove") return forwardToLaravel(request, `/admin/towns/${id}`, { method: "DELETE" });
  return forwardToLaravel(request, `/admin/towns/${id}/${action}`, { method: "POST", body: await request.text() });
}
