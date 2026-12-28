import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

/** POST: start paying to sponsor an ad. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^[0-9a-z]{26}$/i.test(id)) return NextResponse.json({ message: "Ad not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/listings/${id}/sponsor`, { method: "POST", body: await request.text() });
}
