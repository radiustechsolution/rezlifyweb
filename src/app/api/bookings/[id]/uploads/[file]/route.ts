import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; file: string }> };

/** DELETE /api/bookings/{id}/uploads/{file} : the provider removes a file before handing over. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id, file } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id) || !/^\d{1,12}$/.test(file)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/bookings/${id}/uploads/${file}`, { method: "DELETE" });
}
