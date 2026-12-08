import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** PATCH /api/me/site/enquiries/{id} : { status?, read? } */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/enquiries/${id}`, { method: "PATCH", body: await request.text() });
}
