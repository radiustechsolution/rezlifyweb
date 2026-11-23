import { NextResponse, type NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

type Ctx = { params: Promise<{ name: string; reference: string }> };

/** GET /api/sites/{name}/orders/{reference}?preview= : one of the signed-in buyer's orders from this store. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { name, reference } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(name) || !/^[A-Za-z0-9-]{4,20}$/.test(reference)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const preview = request.nextUrl.searchParams.get("preview");
  return publicGet(request, `/sites/${name}/orders/${reference}${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`);
}
