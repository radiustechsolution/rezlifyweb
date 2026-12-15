import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

const bad = (v: string) => !/^\d{1,12}$/.test(v);

/** DELETE /api/me/books/{id}/codes/{codeId} : delete a code. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string; codeId: string }> }) {
  const { id, codeId } = await params;
  if (bad(id) || bad(codeId)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/codes/${codeId}`, { method: "DELETE" });
}

/** PATCH /api/me/books/{id}/codes/{codeId} : show a code on the author's website, or stop. Body: {show_on_site}. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; codeId: string }> }) {
  const { id, codeId } = await params;
  if (bad(id) || bad(codeId)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const text = await request.text();
  if (text.length > 200) return NextResponse.json({ message: "That is too much to send." }, { status: 413 });
  return forwardToLaravel(request, `/me/books/${id}/codes/${codeId}`, { method: "PATCH", body: text });
}
