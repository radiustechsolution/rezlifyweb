import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ upload: string; index: string }> };

/** PUT /api/me/site/audios/uploads/{upload}/{index} : one piece of the file (at most 3 MB), as the raw body. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { upload, index } = await params;
  if (!/^[a-z0-9]{26}$/.test(upload) || !/^\d{1,6}$/.test(index)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/audios/uploads/${upload}/${index}`, { method: "PUT", body: await request.arrayBuffer() });
}
