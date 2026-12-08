import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/me/site/sections/{id} : change a section's look, words, options or visibility. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/sections/${id}`, { method: "PATCH", body: await request.text() });
}

/** DELETE /api/me/site/sections/{id} : remove a section. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/sections/${id}`, { method: "DELETE" });
}
