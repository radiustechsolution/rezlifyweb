import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /api/me/sites/{id} : delete a website (not while it has orders). */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/sites/${id}`, { method: "DELETE" });
}
