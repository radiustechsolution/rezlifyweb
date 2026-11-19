import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ id: string }> };

/** GET: open a business's private CAC certificate, or with ?pending=1 the new one waiting (staff only). */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!/^\d+$/.test(id) || !token) return NextResponse.json({ message: "Not found." }, { status: 404 });

  // ?pending=1: the new certificate waiting in a change, not the one on file.
  const pending = request.nextUrl.searchParams.get("pending") === "1" ? "?pending=1" : "";
  const res = await fetch(`${API_URL}/admin/businesses/${id}/cac-document${pending}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "*/*" },
    cache: "no-store",
  });
  if (!res.ok || !res.body) return NextResponse.json({ message: "Not found." }, { status: 404 });

  return new NextResponse(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": res.headers.get("content-disposition") ?? "inline",
      "Cache-Control": "private, no-store",
    },
  });
}
