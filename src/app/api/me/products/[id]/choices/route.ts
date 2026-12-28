import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };
const missing = () => NextResponse.json({ message: "Not found." }, { status: 404 });

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return missing();
  return forwardToLaravel(request, `/me/products/${id}/choices`, { method: "PUT", body: await request.text() });
}
