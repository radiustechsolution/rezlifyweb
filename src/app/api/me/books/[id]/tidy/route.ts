import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

const bad = (id: string) => !/^\d{1,12}$/.test(id);

/** GET /api/me/books/{id}/tidy : the tidied version waiting to be reviewed. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/tidy`, { method: "GET" });
}

/** POST /api/me/books/{id}/tidy : start the AI tidy. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (bad(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/tidy`, { method: "POST", body: await request.text() });
}
