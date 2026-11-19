import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ slug: string }> };

/** POST /api/shops/{slug}/bookings : send a booking request (multipart, with photos). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/shops/${slug}/bookings`, { method: "POST", body: await request.formData() });
}
