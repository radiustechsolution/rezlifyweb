import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp } from "@/lib/server/laravel";

/** Is this ticket code real? No sign-in. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9]{10}$/.test(code)) return NextResponse.json({ message: "A ticket code has 10 letters and numbers." }, { status: 422 });

  const headers: Record<string, string> = { Accept: "application/json" };
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  try {
    const res = await fetch(`${API_URL}/tickets/${code}/check`, { headers, cache: "no-store" });
    const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server. Please try again." }, { status: 503 });
  }
}
