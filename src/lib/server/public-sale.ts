import type { NextRequest } from "next/server";
import { API_URL, clientIp } from "./laravel";

/** A call to the API for the public book buying page: no sign-in, the visitor's real address passed on so each reader is rate-limited separately. */
export async function callPublic(request: NextRequest, path: string, init: { method?: string; body?: string; accept?: string } = {}): Promise<Response | null> {
  const headers: Record<string, string> = { Accept: init.accept ?? "application/json" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  const ip = clientIp(request.headers);
  if (ip && process.env.API_PROXY_KEY) {
    headers["X-Client-IP"] = ip;
    headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
  }
  try {
    return await fetch(`${API_URL}${path}`, { method: init.method ?? "GET", headers, body: init.body, cache: "no-store", signal: request.signal });
  } catch {
    return null;
  }
}

export const goodToken = (t: string) => /^[a-z0-9]{10}$/.test(t);
export const goodReference = (r: string) => /^BS-[A-Z0-9]{12}$/.test(r);
export const goodDownload = (d: string) => /^[a-z0-9]{32}$/.test(d);
