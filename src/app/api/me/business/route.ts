import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** GET /api/me/business: your business account request or shop, plus the price. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, "/me/business", { method: "GET" });
}

/** POST /api/me/business: apply for a business account (multipart, with shop photos). */
export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "Your photos were too large to send. Try fewer or smaller photos." }, { status: 413 });
  }
  return forwardToLaravel(request, "/me/business", { method: "POST", body: form });
}

/** PATCH /api/me/business: small edits that go live straight away (description, hours, landmark, pin fix, services). */
export async function PATCH(request: NextRequest) {
  return forwardToLaravel(request, "/me/business", { method: "PATCH", body: await request.text() });
}
