import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, clientIp, laravel } from "./laravel";

/**
 * A GET anyone can make. Sends the login token when there is one, so Laravel can mark the
 * signed-in person's own things (for example "mine" on a post).
 */
export async function publicGet(request: NextRequest, path: string, cacheSeconds = 0): Promise<NextResponse> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  try {
    const res = await laravel(path, { token, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({}));
    const headers = cacheSeconds > 0 && !token ? { "Cache-Control": `public, max-age=${cacheSeconds}` } : { "Cache-Control": "no-store" };
    return NextResponse.json(data, { status: res.status, headers });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now." }, { status: 503 });
  }
}
