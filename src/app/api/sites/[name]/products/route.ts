import { NextResponse, type NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";

type Ctx = { params: Promise<{ name: string }> };

const ALLOWED = ["q", "category", "sort", "buy_now", "page", "preview"];

/** GET /api/sites/{name}/products?q=&category=&sort=&page=&preview= : a store's products, 24 a page. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { name } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(name)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const query = new URLSearchParams();
  for (const key of ALLOWED) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) query.set(key, value.slice(0, 120));
  }
  const q = query.toString();
  return publicGet(request, `/sites/${name}/products${q ? `?${q}` : ""}`);
}
