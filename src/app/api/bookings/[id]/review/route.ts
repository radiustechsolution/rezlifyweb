import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/bookings/{id}/review : the customer rates the finished job (multipart, with photos). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/bookings/${id}/review`, { method: "POST", body: await request.formData() });
}
