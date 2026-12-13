import type { NextRequest } from "next/server";
import { notFound, passJson } from "@/lib/server/public-book";
import { callPublic, goodReference } from "@/lib/server/public-sale";

/** POST /api/book-sales/{reference}/check : the reader is back from Paystack; confirm the payment. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  if (!goodReference(reference)) return notFound();
  return passJson(await callPublic(request, `/public/book-sales/${reference}/check`, { method: "POST", body: "{}" }));
}
