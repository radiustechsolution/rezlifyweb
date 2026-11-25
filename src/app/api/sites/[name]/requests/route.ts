import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp, laravel } from "@/lib/server/laravel";

type Ctx = { params: Promise<{ name: string }> };

export const maxDuration = 30;

/**
 * POST /api/sites/{name}/requests : a customer's request from a business website's form.
 * JSON, or multipart when it has photos (the fields in "payload", and photos[]).
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { name } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(name)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const ip = clientIp(request.headers);
  try {
    let res: Response;
    if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const form = await request.formData().catch(() => null);
      if (!form) return NextResponse.json({ message: "We couldn't read your photos. Please try again." }, { status: 400 });
      const headers: Record<string, string> = { Accept: "application/json" };
      if (ip && process.env.API_PROXY_KEY) {
        headers["X-Client-IP"] = ip;
        headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
      }
      res = await fetch(`${API_URL}/sites/${name}/requests`, { method: "POST", headers, body: form, cache: "no-store" });
    } else {
      const body = await request.json().catch(() => null);
      res = await laravel(`/sites/${name}/requests`, { method: "POST", body: body ?? {}, token: null, ip });
    }
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again." }, { status: 503 });
  }
}
