import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** PUT /api/me/books/{id}/reviews/{reviewId} : hide a review from readers, or show it again. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string; reviewId: string }> }) {
  const { id, reviewId } = await params;
  if (!/^\d{1,12}$/.test(id) || !/^\d{1,12}$/.test(reviewId)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return forwardToLaravel(request, `/me/books/${id}/reviews/${reviewId}`, { method: "PUT", body: await request.text() });
}
