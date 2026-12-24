import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ reference: string }> };

/** POST /api/me/ai-top-ups/{reference}/check : ask Paystack and give the tries if it was paid. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { reference } = await params;
  if (!/^AI-[A-Z0-9]{12}$/.test(reference)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/ai-top-ups/${reference}/check`, { method: "POST", body: "{}" });
}
