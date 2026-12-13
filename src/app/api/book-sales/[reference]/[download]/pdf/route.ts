import type { NextRequest } from "next/server";
import { notFound, passFile } from "@/lib/server/public-book";
import { callPublic, goodDownload, goodReference } from "@/lib/server/public-sale";

/** Making the PDF can take a little while. */
export const maxDuration = 120;

/** GET /api/book-sales/{reference}/{download}/pdf : the book, for a reader who paid. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ reference: string; download: string }> }) {
  const { reference, download } = await params;
  if (!goodReference(reference) || !goodDownload(download)) return notFound();
  return passFile(await callPublic(request, `/public/book-sales/${reference}/${download}/pdf`, { accept: "application/pdf, application/json" }), "private, no-store");
}
