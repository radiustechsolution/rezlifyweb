import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; action: string }> };

const ACTIONS = new Set(["approve", "reject", "suspend", "reinstate", "cac"]);

/** POST /api/admin/businesses/{id}/approve | reject | suspend | reinstate | cac */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id, action } = await params;
  if (!/^\d+$/.test(id) || !ACTIONS.has(action)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/admin/businesses/${id}/${action}`, { method: "POST", body: await request.text() });
}
