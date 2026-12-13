import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

const ok = (id: string) => /^\d{1,12}$/.test(id);
const missing = () => NextResponse.json({ message: "Not found." }, { status: 404 });

/** GET /api/me/books/{id} : one book. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return ok(id) ? forwardToLaravel(request, `/me/books/${id}`, { method: "GET" }) : missing();
}

/** PATCH /api/me/books/{id} : save changes (any part of the book). */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return ok(id) ? forwardToLaravel(request, `/me/books/${id}`, { method: "PATCH", body: await request.text() }) : missing();
}

/** DELETE /api/me/books/{id} : remove the book and its pictures. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return ok(id) ? forwardToLaravel(request, `/me/books/${id}`, { method: "DELETE" }) : missing();
}
