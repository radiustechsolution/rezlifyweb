import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/me/site/products/{id}/sizes : the sizes and how many of each. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/products/${id}/sizes`, { method: "PUT", body: await request.text() });
}
