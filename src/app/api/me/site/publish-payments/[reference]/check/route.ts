import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ reference: string }> };

/** POST /api/me/site/publish-payments/{reference}/check : ask Paystack again and put the websites live if it was paid. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { reference } = await params;
  if (!/^PB-[A-Z0-9]{12}$/.test(reference)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/publish-payments/${reference}/check`, { method: "POST", body: "{}" });
}
