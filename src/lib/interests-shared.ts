/** Shared by the browser (records interests) and the server (reads them for the home page). */

export const INTERESTS_COOKIE = "rz_fy";

export type Interests = { terms: string[]; categories: string[] };

/** Reads the cookie the browser keeps up to date. Bad or missing values give no interests. */
export function parseInterests(raw: string | undefined | null): Interests {
  const empty = { terms: [], categories: [] };
  if (!raw) return empty;
  try {
    const v = JSON.parse(decodeURIComponent(raw)) as { t?: unknown; c?: unknown };
    const list = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string").slice(0, 5) : []);
    return { terms: list(v.t), categories: list(v.c).filter((s) => /^[a-z0-9-]+$/.test(s)) };
  } catch {
    return empty;
  }
}
