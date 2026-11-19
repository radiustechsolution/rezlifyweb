import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string }> };

const valid = (id: string) => /^[0-9A-Za-z]{26}$/.test(id);

/** POST /api/posts/{id}/like : like a post. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  return forwardToLaravel(request, `/posts/${id}/like`, { method: "POST" });
}

/** DELETE /api/posts/{id}/like : take the like back. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!valid(id)) return NextResponse.json({ message: "Post not found." }, { status: 404 });
  return forwardToLaravel(request, `/posts/${id}/like`, { method: "DELETE" });
}
