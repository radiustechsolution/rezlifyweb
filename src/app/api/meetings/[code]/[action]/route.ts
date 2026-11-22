import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ code: string; action: string }> };

/** POST /api/meetings/{code}/join | leave | end */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { code, action } = await params;
  if (!/^[A-Za-z0-9]{6,12}$/.test(code) || !["join", "leave", "end"].includes(action)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }
  return forwardToLaravel(request, `/meetings/${code}/${action}`, { method: "POST", body: await request.text() });
}
