import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, clientIp, laravel } from "@/lib/server/laravel";
import { clearTokenCookie, setTokenCookie } from "@/lib/server/token-cookie";
import { forgetTeam } from "@/lib/server/team";

/**
 * The browser talks to these routes; they talk to Laravel.
 * The login token lives in an httpOnly cookie, so page scripts can never read it.
 * On the live site it covers rezlify.com and meet.rezlify.com (see lib/server/token-cookie.ts).
 *
 *   POST /api/auth/login     { email, password }
 *   POST /api/auth/register  { name, email, phone?, password }
 *   POST /api/auth/google    { credential }
 *   POST /api/auth/two-step         { challenge, code }   when sign-in codes are on
 *   POST /api/auth/two-step-resend  { challenge }
 *   GET  /api/auth/me
 *   POST /api/auth/logout
 *   POST /api/auth/forgot-password  { email }
 *   POST /api/auth/reset-password   { token, email, password }
 */

type Ctx = { params: Promise<{ action: string }> };

const SIGN_IN_ACTIONS = new Set(["login", "register", "google", "two-step"]);
const PASSWORD_ACTIONS = new Set(["forgot-password", "reset-password"]);

async function readJson(res: Response) {
  return res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
}

function unreachable() {
  return NextResponse.json(
    { message: "We can't reach the server right now. Please try again in a moment." },
    { status: 503 },
  );
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const { action } = await params;
  const jar = await cookies();

  if (action === "two-step-resend") {
    const body = await request.json().catch(() => ({}));
    try {
      const res = await laravel("/auth/two-step/resend", { method: "POST", body, ip: clientIp(request.headers) });
      return NextResponse.json(await readJson(res), { status: res.status });
    } catch {
      return unreachable();
    }
  }

  if (action === "logout") {
    const token = jar.get(TOKEN_COOKIE)?.value;
    if (token) {
      await laravel("/auth/logout", { method: "POST", token }).catch(() => null);
    }
    await clearTokenCookie();
    await forgetTeam();
    return NextResponse.json({ ok: true });
  }

  // Forgot / reset password: passed straight through (they don't sign you in).
  if (PASSWORD_ACTIONS.has(action)) {
    const body = await request.json().catch(() => ({}));
    try {
      const res = await laravel(`/auth/${action}`, { method: "POST", body, ip: clientIp(request.headers) });
      return NextResponse.json(await readJson(res), { status: res.status });
    } catch {
      return unreachable();
    }
  }

  if (!SIGN_IN_ACTIONS.has(action)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));

  let res: Response;
  try {
    res = await laravel(`/auth/${action}`, {
      method: "POST",
      body: { ...body, device_name: "web" },
      ip: clientIp(request.headers),
      userAgent: request.headers.get("user-agent"),
    });
  } catch {
    return unreachable();
  }

  const data = await readJson(res);

  if (!res.ok) {
    return NextResponse.json(data, { status: res.status });
  }

  // The password was right, but this account also wants the emailed code. No sign-in yet.
  if (data.two_step) return NextResponse.json({ twoStep: true, challenge: data.challenge, email: data.email });

  await setTokenCookie(data.token);
  // Whoever signed in starts on their own account.
  await forgetTeam();
  return NextResponse.json({ user: data.user }, { status: res.status });
}

export async function GET(_request: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (action !== "me") {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const jar = await cookies();
  const token = jar.get(TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  let res: Response;
  try {
    res = await laravel("/auth/me", { token });
  } catch {
    return unreachable();
  }

  if (res.status === 401) {
    await clearTokenCookie();
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const data = await readJson(res);
  return NextResponse.json({ user: res.ok ? data.data : null }, { status: res.status });
}
