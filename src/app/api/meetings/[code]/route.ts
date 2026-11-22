import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ code: string }> };

/** GET /api/meetings/{code} : the join screen. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { code } = await params;
  if (!/^[A-Za-z0-9]{6,12}$/.test(code)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/meetings/${code}`, { method: "GET" });
}
