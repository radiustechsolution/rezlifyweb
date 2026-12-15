import { NextResponse, type NextRequest } from "next/server";
import { passJson, notFound } from "@/lib/server/public-book";
import { callPublic, goodToken } from "@/lib/server/public-sale";

/** POST /api/buy/{token}/code : what the book costs with a discount code. Body: {code}. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!goodToken(token)) return notFound();
  const text = await request.text();
  if (text.length > 500) return NextResponse.json({ message: "That is too much to send." }, { status: 413 });
  return passJson(await callPublic(request, `/public/books/${token}/code`, { method: "POST", body: text }));
}
