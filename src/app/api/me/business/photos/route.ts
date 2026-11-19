import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/business/photos: add photos to an approved business (multipart photos[]). */
export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "Your photos were too large to send. Try fewer or smaller photos." }, { status: 413 });
  }
  return forwardToLaravel(request, "/me/business/photos", { method: "POST", body: form });
}
