import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ upload: string }> };

/** The joining of a big recording can take a moment. */
export const maxDuration = 120;

/** POST /api/me/site/audios/uploads/{upload}/complete : all the pieces are sent; join them and keep the recording. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { upload } = await params;
  if (!/^[a-z0-9]{26}$/.test(upload)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/audios/uploads/${upload}/complete`, { method: "POST", body: await request.text() });
}
