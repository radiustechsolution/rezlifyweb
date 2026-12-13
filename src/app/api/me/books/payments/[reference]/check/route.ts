import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/books/payments/{reference}/check : the person is back from Paystack; confirm the payment. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  if (!/^BK-[A-Z0-9]{12}$/.test(reference)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/payments/${reference}/check`, { method: "POST" });
}
