import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** The "Sell in the marketplace" switch on a product: where it stands, switch on or change, and switch off. */
async function forward(request: NextRequest, { params }: Ctx, method: "GET" | "PUT" | "DELETE") {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/products/${id}/market`, method === "PUT" ? { method, body: await request.text() } : { method });
}

export const GET = (request: NextRequest, ctx: Ctx) => forward(request, ctx, "GET");
export const PUT = (request: NextRequest, ctx: Ctx) => forward(request, ctx, "PUT");
export const DELETE = (request: NextRequest, ctx: Ctx) => forward(request, ctx, "DELETE");
