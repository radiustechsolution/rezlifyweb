import { NextResponse, type NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/shops/{slug} : a business page's content (used by the webpage builder's preview). */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return publicGet(request, `/shops/${slug}`);
}
