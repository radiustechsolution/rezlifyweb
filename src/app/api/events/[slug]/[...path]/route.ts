import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp } from "@/lib/server/laravel";

/** What a guest's browser asks: register, and open their own ticket. No sign-in. */
type Ctx = { params: Promise<{ slug: string; path: string[] }> };

async function pass(request: NextRequest, { params }: Ctx) {
  const { slug, path } = await params;
  const rest = path.join("/");
  const allowed = request.method === "POST" ? rest === "register" || rest === "flyer-made" || /^orders\/EV-[A-Z0-9]{12}\/check$/.test(rest) : /^tickets\/[A-Za-z0-9]{10}$/.test(rest);
  if (!/^[a-z0-9-]{3,90}$/.test(slug) || !allowed) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const headers: Record<string, string> = { Accept: "application/json" };
  const body = request.method === "POST" ? await request.text() : undefined;
  if (body) headers["Content-Type"] = "application/json";
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  try {
    const res = await fetch(`${API_URL}/events/${slug}/${rest}`, { method: request.method, headers, body, cache: "no-store" });
    const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server. Check your internet and try again." }, { status: 503 });
  }
}

export { pass as GET, pass as POST };
