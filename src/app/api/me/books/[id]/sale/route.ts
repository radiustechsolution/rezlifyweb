import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

const bad = (id: string) => !/^\d{1,12}$/.test(id);

/** GET /api/me/books/{id}/sale : the price, the buying link and the sales so far. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/sale`, { method: "GET" });
}

/** PUT /api/me/books/{id}/sale : set the price, or null to stop selling. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/sale`, { method: "PUT", body: await request.text() });
}
