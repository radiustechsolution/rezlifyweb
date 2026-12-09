import { NextResponse, type NextRequest } from "next/server";
import { accessCookie, GALLERY_TOKEN, galleryHeaders } from "@/lib/server/galleries";
import { API_URL, clientIp } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ token: string; photo: string }> };

/**
 * PUT /api/galleries/{token}/photos/{photo}/favourite : { favourite: boolean }. A client hearts a picture or takes the heart back.
 * Open to anyone with the link (and the PIN, when there is one), so there is no sign-in.
 */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { token, photo } = await params;
  if (!GALLERY_TOKEN.test(token) || !/^\d{1,12}$/.test(photo)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const body = await request.json().catch(() => null);
  if (typeof body?.favourite !== "boolean") return NextResponse.json({ message: "Say whether this is a favourite." }, { status: 422 });

  const access = request.cookies.get(accessCookie(token))?.value;

  let res: Response;
  try {
    res = await fetch(`${API_URL}/galleries/${token}/photos/${photo}/favourite`, {
      method: "PUT",
      headers: galleryHeaders({ ip: clientIp(request.headers), access, json: true }),
      body: JSON.stringify({ favourite: body.favourite }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = res.status === 429 ? "Slow down a little and try again." : (data?.message ?? "That did not save.");
    return NextResponse.json({ message }, { status: res.status });
  }
  return NextResponse.json({ favourite: Boolean(data?.data?.favourite), favouriteCount: Number(data?.data?.favourite_count ?? 0) });
}
