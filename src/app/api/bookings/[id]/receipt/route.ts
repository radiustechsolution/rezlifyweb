import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/bookings/{id}/receipt : the receipt, once paid (its customer or its artisan). */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/bookings/${id}/receipt`, { method: "GET" });
}
