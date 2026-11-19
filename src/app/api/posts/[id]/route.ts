import { NextResponse, type NextRequest } from "next/server";
import { publicGet } from "@/lib/server/optional";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

const valid = (id: string) => /^[0-9A-Za-z]{26}$/.test(id);

/** GET /api/posts/{id} : one post. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  return publicGet(request, `/posts/${id}`);
}

/** DELETE /api/posts/{id} : its author deletes it. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  return forwardToLaravel(request, `/posts/${id}`, { method: "DELETE" });
}
