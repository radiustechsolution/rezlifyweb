import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/me/site/galleries/{id} : one project. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/galleries/${id}`, { method: "GET" });
}

/** PATCH /api/me/site/galleries/{id} : rename, change the download setting, switch the link on or off. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/galleries/${id}`, { method: "PATCH", body: await request.text() });
}

/** DELETE /api/me/site/galleries/{id} : remove a project and its pictures. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/galleries/${id}`, { method: "DELETE" });
}
