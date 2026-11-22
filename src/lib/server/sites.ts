import { cookies } from "next/headers";
import { cache } from "react";
import type { SitePublic } from "@/lib/sites";
import { TOKEN_COOKIE, laravel } from "./laravel";

export type SiteLookup = { kind: "page"; site: SitePublic } | { kind: "moved"; to: string } | { kind: "missing" } | { kind: "down" };

/**
 * A business webpage by name. The signed-in owner (the sign-in cookie covers *.rezlify.com)
 * gets their draft; a 15-minute preview link does too; everyone else gets the approved, paid page.
 */
export const getSite = cache(async (name: string, preview: string | null): Promise<SiteLookup> => {
  if (!/^[a-z0-9-]{1,40}$/.test(name)) return { kind: "missing" };
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  try {
    const res = await laravel(`/sites/${name}${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`, { token });
    if (res.status === 404) return { kind: "missing" };
    if (!res.ok) return { kind: "down" };
    const body = (await res.json()) as { data?: SitePublic; redirectTo?: string };
    if (body.redirectTo) return { kind: "moved", to: body.redirectTo };
    return body.data ? { kind: "page", site: body.data } : { kind: "missing" };
  } catch {
    return { kind: "down" };
  }
});
