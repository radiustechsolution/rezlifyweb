import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

const bad = (id: string) => !/^\d{1,12}$/.test(id);

/** POST /api/me/books/{id}/write/start */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/write/start`, { method: "POST", body: await request.text() });
}
