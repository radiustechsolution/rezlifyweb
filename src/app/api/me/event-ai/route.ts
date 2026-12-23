import { type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** Reading a flyer can take a while. */
export const maxDuration = 60;

/** "Fill with AI" for a new event or form, passed on to the API. */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/me/event-ai-fill", { method: "POST", body: await request.formData() });
}
