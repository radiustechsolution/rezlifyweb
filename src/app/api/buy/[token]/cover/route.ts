import type { NextRequest } from "next/server";
import { notFound, passFile } from "@/lib/server/public-book";
import { callPublic, goodToken } from "@/lib/server/public-sale";

/** GET /api/buy/{token}/cover : the front cover picture. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!goodToken(token)) return notFound();
  return passFile(await callPublic(request, `/public/books/${token}/sale-cover`, { accept: "image/*, application/json" }), "public, max-age=300");
}
