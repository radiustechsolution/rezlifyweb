import { cookies, headers } from "next/headers";
import { isRezlifyHost, MAIN_HOST } from "@/lib/meet-host";
import { TOKEN_COOKIE, TOKEN_MAX_AGE } from "./laravel";

/**
 * The sign-in cookie.
 *
 * On the live site it's set for .rezlify.com, so the same sign-in works on rezlify.com and
 * meet.rezlify.com. Locally and on Vercel previews it stays on that one address.
 * rz_shared marks browsers that already have the shared cookie (see src/proxy.ts, which
 * quietly upgrades older sign-ins).
 */

export const SHARED_MARK = "rz_shared";

export const tokenCookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

async function cookieDomain(): Promise<string | undefined> {
  const host = (await headers()).get("host");
  return isRezlifyHost(host) ? `.${MAIN_HOST}` : undefined;
}

/** Signs this browser in. */
export async function setTokenCookie(token: string): Promise<void> {
  const jar = await cookies();
  const domain = await cookieDomain();
  jar.set(TOKEN_COOKIE, token, { ...tokenCookieBase, domain, maxAge: TOKEN_MAX_AGE });
  if (domain) jar.set(SHARED_MARK, "1", { ...tokenCookieBase, httpOnly: false, domain, maxAge: 60 * 60 * 24 * 365 });
}

/** Signs this browser out (on every rezlify.com address). */
export async function clearTokenCookie(): Promise<void> {
  const jar = await cookies();
  const domain = await cookieDomain();
  if (domain) jar.delete({ name: TOKEN_COOKIE, path: "/", domain });
  else jar.delete(TOKEN_COOKIE);
}
