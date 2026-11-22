import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/me/site/photos multipart { photo } : a photo for the webpage (testimonials). */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/site/photos", { method: "POST", body: await request.formData() });
}
