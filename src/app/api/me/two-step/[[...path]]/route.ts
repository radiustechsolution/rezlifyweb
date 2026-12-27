import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** Turning the sign-in code on and off. */
type Ctx = { params: Promise<{ path?: string[] }> };

async function pass(request: NextRequest, { params }: Ctx) {
  const rest = ((await params).path ?? []).join("/");
  if (request.method === "POST" && rest === "code") return forwardToLaravel(request, "/me/two-step/code", { method: "POST" });
  if (request.method === "PUT" && rest === "") return forwardToLaravel(request, "/me/two-step", { method: "PUT", body: await request.text() });
  return NextResponse.json({ message: "Not found." }, { status: 404 });
}

export { pass as POST, pass as PUT };
