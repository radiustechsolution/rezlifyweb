import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

const ok = (id: string) => /^\d{1,12}$/.test(id);
const missing = () => NextResponse.json({ message: "Not found." }, { status: 404 });

/** GET /api/me/site/audios/{id} : one recording (used to see when its conversion has finished). */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return ok(id) ? forwardToLaravel(request, `/me/site/audios/${id}`, { method: "GET" }) : missing();
}

/** PATCH /api/me/site/audios/{id} : rename it. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return ok(id) ? forwardToLaravel(request, `/me/site/audios/${id}`, { method: "PATCH", body: await request.text() }) : missing();
}

/** DELETE /api/me/site/audios/{id} : remove it and its files. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return ok(id) ? forwardToLaravel(request, `/me/site/audios/${id}`, { method: "DELETE" }) : missing();
}
