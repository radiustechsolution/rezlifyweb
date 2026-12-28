import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };
const missing = () => NextResponse.json({ message: "Not found." }, { status: 404 });

export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return missing();
  return forwardToLaravel(request, `/me/products/${id}/photos`, { method: "POST", body: await request.formData() });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return missing();
  return forwardToLaravel(request, `/me/products/${id}/photos`, { method: "PATCH", body: await request.text() });
}
