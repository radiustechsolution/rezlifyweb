import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /api/comments/{id} : its author, or the post's author, deletes it. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,18}$/.test(id)) return NextResponse.json({ message: "Comment not found." }, { status: 404 });
  return forwardToLaravel(request, `/comments/${id}`, { method: "DELETE" });
}
