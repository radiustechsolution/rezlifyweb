import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

const bad = (id: string) => !/^\d{1,12}$/.test(id);

/** GET /api/me/books/{id}/codes : the book's discount codes. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/codes`, { method: "GET" });
}

/** POST /api/me/books/{id}/codes : make a code. Body: {code, percent, ends_on?, max_uses?}. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/codes`, { method: "POST", body: await request.text() });
}
