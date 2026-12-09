import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; photo: string }> };

/** DELETE /api/me/site/galleries/{id}/photos/{photo} : take one picture out of a project. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id, photo } = await params;
  if (!/^\d{1,12}$/.test(id) || !/^\d{1,12}$/.test(photo)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/galleries/${id}/photos/${photo}`, { method: "DELETE" });
}
