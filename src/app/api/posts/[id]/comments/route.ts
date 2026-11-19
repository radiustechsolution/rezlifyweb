import { NextResponse, type NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

const valid = (id: string) => /^[0-9A-Za-z]{26}$/.test(id);

/** GET /api/posts/{id}/comments?cursor= : the comments, oldest first. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  const cursor = request.nextUrl.searchParams.get("cursor");
  return publicGet(request, `/posts/${id}/comments${cursor ? `?cursor=${encodeURIComponent(cursor.slice(0, 400))}` : ""}`);
}

/** POST /api/posts/{id}/comments { body } : add a comment. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  return forwardToLaravel(request, `/posts/${id}/comments`, { method: "POST", body: await request.text() });
}
