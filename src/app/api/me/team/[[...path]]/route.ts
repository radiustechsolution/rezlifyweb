import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** Team members, invites and door links, passed on to the API with the person's sign-in. */
type Ctx = { params: Promise<{ path?: string[] }> };

const ALLOWED: Record<string, RegExp> = {
  GET: /^(|doors)$/,
  POST: /^(|invites\/\d{1,18}\/accept)$/,
  PATCH: /^\d{1,18}$/,
  DELETE: /^(\d{1,18}|memberships\/\d{1,18})$/,
};

async function pass(request: NextRequest, { params }: Ctx) {
  const rest = ((await params).path ?? []).join("/");
  const method = request.method;
  if (!ALLOWED[method]?.test(rest)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const body = method === "POST" || method === "PATCH" ? await request.text() : undefined;
  return forwardToLaravel(request, `/me/team${rest ? `/${rest}` : ""}`, { method, body: body || undefined });
}

export { pass as GET, pass as POST, pass as PATCH, pass as DELETE };
