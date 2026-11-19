import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; action: string }> };

/** POST /api/admin/verifications/{id}/approve | reject { reason } */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id, action } = await params;
  if (!/^\d+$/.test(id) || !["approve", "reject"].includes(action)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/admin/verifications/${id}/${action}`, { method: "POST", body: await request.text() });
}
