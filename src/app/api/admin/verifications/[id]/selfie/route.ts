import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ id: string }> };

/** GET: the private selfie for a getting-paid check (staff only; never cached). */
export async function GET(_request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!/^\d+$/.test(id) || !token) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const res = await fetch(`${API_URL}/admin/verifications/${id}/selfie`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "*/*" },
    cache: "no-store",
  });
  if (!res.ok || !res.body) return NextResponse.json({ message: "Not found." }, { status: 404 });

  return new NextResponse(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "private, no-store",
    },
  });
}
