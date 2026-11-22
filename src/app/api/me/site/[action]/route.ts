import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ action: string }> };

const POSTS = ["submit", "preview-link", "payment"];

/** POST /api/me/site/submit | preview-link | payment */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (!POSTS.includes(action)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/site/${action}`, { method: "POST", body: await request.text() });
}

/** PATCH /api/me/site/name { name } : change the address. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (action !== "name") return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, "/me/site/name", { method: "PATCH", body: await request.text() });
}
