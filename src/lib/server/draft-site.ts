import { cookies } from "next/headers";
import { camelKeys } from "@/lib/camel";
import { API_URL, TOKEN_COOKIE } from "./laravel";
import { teamHeaders } from "./team";
import { draftSource, type SliceSource } from "./store-data";
import type { PublishedSite } from "./sites";

export const PREVIEW_PATH = "/site-preview";

type Draft = Omit<PublishedSite, "pages"> & {
  pages: (Omit<PublishedSite["pages"][number], "sections"> & {
    isVisible: boolean;
    sections: (PublishedSite["pages"][number]["sections"][number] & { isVisible: boolean })[];
  })[];
};

/** `source` fetches slices of the owner's visible products as they are now. */
export type DraftLookup = { kind: "site"; site: PublishedSite; source: SliceSource } | { kind: "signin" } | { kind: "none" } | { kind: "down" };

/** The signed-in owner's website as they are editing it now (not what visitors see), shaped like a published one. */
export async function getDraftSite(): Promise<DraftLookup> {
  const jar = await cookies();
  const token = jar.get(TOKEN_COOKIE)?.value;
  if (!token) return { kind: "signin" };

  // The website being worked on (a business can have several); none means the oldest.
  const chosen = jar.get("rz_site")?.value ?? "";
  const authHeaders: Record<string, string> = { Accept: "application/json", Authorization: `Bearer ${token}`, ...(/^[0-9A-Za-z]{26}$/.test(chosen) ? { "X-Site": chosen } : {}) };

  Object.assign(authHeaders, await teamHeaders());

  let res: Response;
  try {
    res = await fetch(`${API_URL}/me/site`, { headers: authHeaders, cache: "no-store" });
  } catch {
    return { kind: "down" };
  }
  if (res.status === 401) return { kind: "signin" };
  if (res.status === 404) return { kind: "none" };
  if (!res.ok) return { kind: "down" };

  const body = await res.json().catch(() => null);
  if (!body?.data) return { kind: "down" };

  const draft = camelKeys<Draft>(body.data);

  return {
    kind: "site",
    source: draftSource(authHeaders),
    site: {
      ...draft,
      name: draft.name ?? "preview",
      basePath: PREVIEW_PATH,
      pages: draft.pages.filter((p) => p.isVisible).map((p) => ({ ...p, sections: p.sections.filter((s) => s.isVisible) })),
    },
  };
}
