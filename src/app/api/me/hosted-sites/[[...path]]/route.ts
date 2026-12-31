import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/**
 * /api/me/hosted-sites… : the owner's "bring your own code" websites, passed on to the API.
 * Only the addresses listed here go through.
 */
type Context = { params: Promise<{ path?: string[] }> };

const ID = "[0-9A-Za-z]{26}";
const ALLOWED: Record<string, RegExp> = {
  GET: new RegExp(`^(|/check|/${ID})$`),
  POST: new RegExp(`^(|/uploads|/${ID}/versions|/${ID}/versions/\\d{1,9}/restore|/${ID}/take-down)$`),
  DELETE: new RegExp(`^/${ID}$`),
  PUT: /^\/uploads\/[a-z0-9]{26}\/\d{1,3}$/,
};

async function pass(request: NextRequest, context: Context) {
  const { path = [] } = await context.params;
  const rest = path.map((part) => `/${part}`).join("");
  if (!ALLOWED[request.method]?.test(rest)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const body = request.method === "GET" ? undefined : await request.arrayBuffer();
  return forwardToLaravel(request, `/me/hosted-sites${rest}${request.nextUrl.search}`, { method: request.method, body });
}

export { pass as GET, pass as POST, pass as PUT, pass as DELETE };
