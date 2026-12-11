import { NextResponse, type NextRequest } from "next/server";
import { API_URL, clientIp } from "@/lib/server/laravel";

/**
 * What a visitor's browser asks of a business website's shop: basket and checkout. No sign-in; the basket
 * token travels in a header. Only these addresses are passed on, and only to the website named in the address.
 */
type Ctx = { params: Promise<{ name: string; path: string[] }> };

const ALLOWED: { method: string; path: RegExp }[] = [
  { method: "GET", path: /^basket$/ },
  { method: "GET", path: /^products$/ },
  { method: "POST", path: /^basket\/items$/ },
  { method: "PATCH", path: /^basket\/items\/\d{1,12}$/ },
  { method: "DELETE", path: /^basket\/items\/\d{1,12}$/ },
  { method: "POST", path: /^checkout$/ },
  { method: "POST", path: /^enquiries$/ },
  { method: "GET", path: /^orders\/[A-Za-z0-9]{6,8}$/ },
];

async function pass(request: NextRequest, { params }: Ctx) {
  const { name, path } = await params;
  const rest = path.join("/");
  const method = request.method;

  if (!/^[a-z0-9-]{3,30}$/.test(name) || !ALLOWED.some((a) => a.method === method && a.path.test(rest))) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = request.headers.get("x-basket-token");
  if (token && /^[A-Za-z0-9]{10,80}$/.test(token)) headers["X-Basket-Token"] = token;
  const body = method === "POST" || method === "PATCH" ? await request.text() : undefined;
  if (body) headers["Content-Type"] = "application/json";

  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  const ua = request.headers.get("user-agent");
  if (ua) headers["User-Agent"] = ua.slice(0, 200);

  const query = method === "GET" && (rest.startsWith("orders/") || rest === "products") ? request.nextUrl.search : "";

  let res: Response;
  try {
    res = await fetch(`${API_URL}/sites/${name}/${rest}${query}`, { method, headers, body, cache: "no-store" });
  } catch {
    return NextResponse.json({ message: "We can't reach the shop right now. Please try again in a moment." }, { status: 503 });
  }
  const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
  return NextResponse.json(data, { status: res.status });
}

export { pass as GET, pass as POST, pass as PATCH, pass as DELETE };
