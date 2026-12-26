import { NextResponse, type NextRequest } from "next/server";
import { readEvent } from "@/lib/server/events";
import { API_URL, clientIp } from "@/lib/server/laravel";

/** What a guest's browser asks: register, and open their own ticket. No sign-in. */
type Ctx = { params: Promise<{ slug: string; path: string[] }> };

async function pass(request: NextRequest, { params }: Ctx) {
  const { slug, path } = await params;
  const rest = path.join("/");
  const allowed = request.method === "POST" ? rest === "register" || rest === "line" || /^tickets\/[A-Za-z0-9]{10}\/refund$/.test(rest) || rest === "report" || rest === "flyer-made" || /^orders\/EV-[A-Z0-9]{12}\/check$/.test(rest) : /^tickets\/[A-Za-z0-9]{10}$/.test(rest);
  // The logo from our own address, so it can be drawn onto a ticket that saves.
  if (request.method === "GET" && (rest === "logo" || rest === "banner") && /^[a-z0-9-]{3,90}$/.test(slug)) {
    const event = await readEvent(slug, { Accept: "application/json" });
    const url = event && event !== "down" ? event[`${rest}Url`] : null;
    const file = url ? await fetch(new URL(url, API_URL), { cache: "no-store" }).catch(() => null) : null;
    const type = file?.headers.get("content-type") ?? "";
    if (!file?.ok || !type.startsWith("image/")) return NextResponse.json({ message: "No picture." }, { status: 404 });
    return new NextResponse(file.body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=300, s-maxage=300" } });
  }
  // For people waiting in the line: is there still anything to book? Kept at the edge, so it costs the server nothing.
  if (request.method === "GET" && rest === "status" && /^[a-z0-9-]{3,90}$/.test(slug)) {
    const event = await readEvent(slug, { Accept: "application/json" });
    if (!event || event === "down") return NextResponse.json({ message: "Not found." }, { status: event === null ? 404 : 503 });
    const soldOut = event.tickets.length > 0 && event.tickets.every((t) => t.soldOut);
    return NextResponse.json({ closed_reason: event.closedReason ?? (soldOut ? "Tickets have sold out." : null) }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=10" } });
  }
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
