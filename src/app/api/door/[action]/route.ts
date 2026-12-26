import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp } from "@/lib/server/laravel";

/** Door staff's phones: the count and their scans. The link's secret travels in a header, not the address. */
type Ctx = { params: Promise<{ action: string }> };

async function pass(request: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (!(request.method === "GET" ? ["list"] : ["scans", "undo"]).includes(action)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const headers: Record<string, string> = { Accept: "application/json", "X-Door-Token": request.headers.get("x-door-token") ?? "" };
  const body = request.method === "POST" ? await request.text() : undefined;
  if (body) headers["Content-Type"] = "application/json";
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }

  try {
    const res = await fetch(`${API_URL}/door/${action}${request.method === "GET" ? request.nextUrl.search : ""}`, { method: request.method, headers, body, cache: "no-store" });
    const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server." }, { status: 503 });
  }
}

export { pass as GET, pass as POST };
