import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/listings/suggest: "fill in from a photo" (multipart photos[]). Returns a draft ad; nothing is saved. */
export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "That photo is too large. Try a smaller one." }, { status: 413 });
  }
  return forwardToLaravel(request, "/listings/suggest", { method: "POST", body: form });
}
