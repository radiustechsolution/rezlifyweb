import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { API_URL, TOKEN_COOKIE } from "@/lib/server/laravel";
import { forwardToLaravel } from "@/lib/server/proxy";

/** The organiser's forms and events, passed on to the API with their sign-in. */
type Ctx = { params: Promise<{ path?: string[] }> };

const ID = "[0-9A-Za-z]{26}";
const ALLOWED: Record<string, RegExp> = {
  GET: new RegExp(`^(|${ID}|${ID}/registrations(\\.csv)?)$`),
  POST: new RegExp(`^(|${ID}/(duplicate|images|checkin|flyer))$`),
  PATCH: new RegExp(`^${ID}$`),
  DELETE: new RegExp(`^${ID}(/flyer|/images/(banner|logo))?$`),
};

async function pass(request: NextRequest, { params }: Ctx) {
  const rest = ((await params).path ?? []).join("/");
  const method = request.method;
  if (!ALLOWED[method]?.test(rest)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const path = `/me/events${rest ? `/${rest}` : ""}`;

  // The spreadsheet is a file, not JSON.
  if (rest.endsWith(".csv")) {
    const token = (await cookies()).get(TOKEN_COOKIE)?.value;
    if (!token) return NextResponse.json({ message: "Please sign in to continue." }, { status: 401 });
    const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: "text/csv" }, cache: "no-store" });
    if (!res.ok) return NextResponse.json({ message: "We couldn't make the file." }, { status: res.status });
    return new NextResponse(res.body, {
      headers: { "Content-Type": "text/csv; charset=UTF-8", "Content-Disposition": res.headers.get("content-disposition") ?? 'attachment; filename="registrations.csv"' },
    });
  }

  if (method === "POST" && (rest.endsWith("/images") || rest.endsWith("/flyer"))) return forwardToLaravel(request, path, { method, body: await request.formData() });
  const body = method === "POST" || method === "PATCH" ? await request.text() : undefined;
  return forwardToLaravel(request, `${path}${method === "GET" ? request.nextUrl.search : ""}`, { method, body: body || undefined });
}

export { pass as GET, pass as POST, pass as PATCH, pass as DELETE };
