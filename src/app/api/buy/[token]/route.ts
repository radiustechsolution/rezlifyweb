import { NextResponse, type NextRequest } from "next/server";
import { passJson, notFound } from "@/lib/server/public-book";
import { callPublic, goodToken } from "@/lib/server/public-sale";

/** GET /api/buy/{token} : what the buying page shows. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!goodToken(token)) return notFound();
  return passJson(await callPublic(request, `/public/books/${token}/sale`));
}

/** POST /api/buy/{token} : starts the payment. Body: {name?, email}. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!goodToken(token)) return notFound();
  const text = await request.text();
  if (text.length > 2000) return NextResponse.json({ message: "That is too much to send." }, { status: 413 });
  return passJson(await callPublic(request, `/public/books/${token}/buy`, { method: "POST", body: text }));
}
