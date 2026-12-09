import { NextResponse, type NextRequest } from "next/server";
import { accessCookie, GALLERY_TOKEN, galleryHeaders } from "@/lib/server/galleries";
import { API_URL, clientIp } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ token: string }> };

const MONTH = 60 * 60 * 24 * 30;

/**
 * POST /api/galleries/{token}/unlock : { pin }. A right PIN earns a pass, kept in an httpOnly cookie,
 * so the PIN is typed once per gallery and never kept in the page or the address.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  if (!GALLERY_TOKEN.test(token)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const body = await request.json().catch(() => null);
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";
  if (!/^\d{4,6}$/.test(pin)) return NextResponse.json({ message: "Enter the PIN you were given." }, { status: 422 });

  let res: Response;
  try {
    res = await fetch(`${API_URL}/galleries/${token}/unlock`, {
      method: "POST",
      headers: galleryHeaders({ ip: clientIp(request.headers), json: true }),
      body: JSON.stringify({ pin }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      res.status === 429 ? "Too many tries. Please wait a minute and try again." : (data?.errors?.pin?.[0] ?? data?.message ?? "That PIN did not work.");
    return NextResponse.json({ message }, { status: res.status });
  }

  const access = String(data?.data?.access ?? "");
  const out = NextResponse.json({ ok: true });
  if (access) {
    out.cookies.set({ name: accessCookie(token), value: access, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MONTH });
  }
  return out;
}
