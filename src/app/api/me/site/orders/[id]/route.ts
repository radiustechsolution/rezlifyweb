import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** PATCH /api/me/site/orders/{id} : { status } moves an order along. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/orders/${id}`, { method: "PATCH", body: await request.text() });
}
