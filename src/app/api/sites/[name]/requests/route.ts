import { NextResponse, type NextRequest } from "next/server";
import { clientIp, laravel } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ name: string }> };

/** POST /api/sites/{name}/requests : a customer's request from a business website's form. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { name } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(name)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const body = await request.json().catch(() => null);
  try {
    const res = await laravel(`/sites/${name}/requests`, { method: "POST", body: body ?? {}, token: null, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again." }, { status: 503 });
  }
}
