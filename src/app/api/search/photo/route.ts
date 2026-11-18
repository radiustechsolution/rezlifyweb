import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE, clientIp } from "@/lib/server/laravel";

/**
 * POST /api/search/photo: search with a photo (multipart "photo"). Guests can use it too,
 * so this passes the visitor's IP (for the daily limit) and their login if they have one.
 */
export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "That photo is too large. Try a smaller one." }, { status: 413 });
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (token) headers.Authorization = `Bearer ${token}`;
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  try {
    const res = await fetch(`${API_URL}/search/photo`, { method: "POST", headers, body: form, cache: "no-store" });
    const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }
}
