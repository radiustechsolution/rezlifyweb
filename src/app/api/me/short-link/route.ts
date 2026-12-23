import { type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** Asks the API whether a short link is free, with the organiser's sign-in. */
export async function GET(request: NextRequest) {
  return forwardToLaravel(request, `/me/short-link${request.nextUrl.search}`, { method: "GET" });
}
