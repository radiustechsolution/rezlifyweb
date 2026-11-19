import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/bookings/{id}/resolve { outcome: refund|release|split, refund_naira?, note } */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/admin/bookings/${id}/resolve`, { method: "POST", body: await request.text() });
}
