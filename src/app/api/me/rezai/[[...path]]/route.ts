import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/**
 * /api/me/rezai… : the signed-in person's Rezlify AI websites, passed on to the API.
 * Only the addresses listed here go through.
 */
type Context = { params: Promise<{ path?: string[] }> };

const ID = "[0-9A-Za-z]{26}";
const ALLOWED: Record<string, RegExp> = {
  GET: new RegExp(`^(|/profile|/${ID}(/inbox|/code)?)$`),
  PUT: /^\/profile$/,
  POST: new RegExp(`^(|/pictures|/${ID}/(changes|build|edit|undo|stop|publish)|/top-ups|/top-ups/AI-[A-Z0-9]{12}/check|/plan/cancel)$`),
  DELETE: new RegExp(`^/${ID}(/inbox/${ID})?$`),
};

async function pass(request: NextRequest, context: Context) {
  const { path = [] } = await context.params;
  const rest = path.map((part) => `/${part}`).join("");
  if (!ALLOWED[request.method]?.test(rest)) return NextResponse.json({ message: "Not found." }, { status: 404 });

  let body: FormData | ArrayBuffer | undefined;
  if (rest === "/pictures") {
    // A file has to be read as a form, or the API cannot tell where it starts.
    try {
      body = await request.formData();
    } catch {
      return NextResponse.json({ message: "That picture is too large. Try a smaller one." }, { status: 413 });
    }
  } else if (request.method !== "GET") {
    body = await request.arrayBuffer();
  }
  return forwardToLaravel(request, `/me/rezai${rest}`, { method: request.method, body });
}

export { pass as GET, pass as POST, pass as PUT, pass as DELETE };
