import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, clientIp, laravel } from "@/lib/server/laravel";

/** GET /api/sponsored: the sponsored ads for this visitor's place. */
export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of ["state", "city", "category", "q"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value.slice(0, 80));
  }
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  try {
    const res = await laravel(`/sponsored?${params}`, { token, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
