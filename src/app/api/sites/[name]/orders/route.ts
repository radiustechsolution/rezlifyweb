import { NextResponse, type NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

type Ctx = { params: Promise<{ name: string }> };

/** GET /api/sites/{name}/orders?preview= : the signed-in buyer's orders from this store. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { name } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(name)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const preview = request.nextUrl.searchParams.get("preview");
  return publicGet(request, `/sites/${name}/orders${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`);
}
