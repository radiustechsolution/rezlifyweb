import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; action: string }> };

// Our action name → the API path after /admin/businesses/{id}/
const ACTIONS: Record<string, string> = {
  approve: "approve",
  reject: "reject",
  suspend: "suspend",
  reinstate: "reinstate",
  cac: "cac",
  renew: "renew",
  "decline-renewal": "renewal/decline",
  "services-approve": "services/approve",
  "services-reject": "services/reject",
  "changes-approve": "changes/approve",
  "changes-reject": "changes/reject",
};

/** POST /api/admin/businesses/{id}/approve | reject | suspend | reinstate | cac | renew | decline-renewal */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id, action } = await params;
  if (!/^\d+$/.test(id) || !Object.hasOwn(ACTIONS, action)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/admin/businesses/${id}/${ACTIONS[action]}`, { method: "POST", body: await request.text() });
}
