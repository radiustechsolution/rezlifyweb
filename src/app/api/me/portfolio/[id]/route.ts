import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

const valid = (id: string) => /^\d{1,18}$/.test(id);

/** POST /api/me/portfolio/{id} : save changes (multipart: fields, keep[], new photos[]). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Project not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/portfolio/${id}`, { method: "POST", body: await request.formData() });
}

/** DELETE /api/me/portfolio/{id} : remove a project. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Project not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/portfolio/${id}`, { method: "DELETE" });
}
