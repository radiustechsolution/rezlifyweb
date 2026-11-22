import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/packages/{id}/buy { note } : order a package (a booking that's already priced). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/packages/${id}/buy`, { method: "POST", body: await request.text() });
}
