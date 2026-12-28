import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ reference: string }> };

/** POST: has the payment arrived? */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { reference } = await params;
  if (!/^SP-[A-Z0-9]{12}$/.test(reference)) return NextResponse.json({ message: "Payment not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/sponsor/${reference}/check`, { method: "POST" });
}
