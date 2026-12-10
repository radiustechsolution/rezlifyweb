import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ reference: string }> };

/** POST /api/me/site/gallery-packs/{reference}/check : back from paying; confirm it and give the room. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { reference } = await params;
  if (!/^GP-[A-Z0-9]{12}$/.test(reference)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/gallery-packs/${reference}/check`, { method: "POST", body: "{}" });
}
