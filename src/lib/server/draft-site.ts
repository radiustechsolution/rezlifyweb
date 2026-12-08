import { cookies } from "next/headers";
import { camelKeys } from "@/lib/camel";
import { API_URL, TOKEN_COOKIE } from "./laravel";
import type { PublishedProduct, PublishedSite } from "./sites";

export const PREVIEW_PATH = "/site-preview";

type Draft = Omit<PublishedSite, "pages"> & {
  pages: (Omit<PublishedSite["pages"][number], "sections"> & {
    isVisible: boolean;
    sections: (PublishedSite["pages"][number]["sections"][number] & { isVisible: boolean })[];
  })[];
};

export type DraftLookup = { kind: "site"; site: PublishedSite } | { kind: "signin" } | { kind: "none" } | { kind: "down" };

/** The signed-in owner's website as they are editing it now (not what visitors see), shaped like a published one. */
export async function getDraftSite(): Promise<DraftLookup> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return { kind: "signin" };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/me/site`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store" });
  } catch {
    return { kind: "down" };
  }
  if (res.status === 401) return { kind: "signin" };
  if (res.status === 404) return { kind: "none" };
  if (!res.ok) return { kind: "down" };

  const body = await res.json().catch(() => null);
  if (!body?.data) return { kind: "down" };

  const draft = camelKeys<Draft>(body.data);

  // The owner's products as they are now; hidden ones stay out, as they will for visitors.
  let products: PublishedProduct[] = [];
  try {
    const list = await fetch(`${API_URL}/me/site/products`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store" });
    const listBody = list.ok ? await list.json().catch(() => null) : null;
    if (Array.isArray(listBody?.data)) {
      products = camelKeys<(PublishedProduct & { isVisible: boolean })[]>(listBody.data).filter((p) => p.isVisible);
    }
  } catch {
    // The page still previews without products.
  }
  return {
    kind: "site",
    site: {
      ...draft,
      name: draft.name ?? "preview",
      basePath: PREVIEW_PATH,
      products,
      pages: draft.pages.filter((p) => p.isVisible).map((p) => ({ ...p, sections: p.sections.filter((s) => s.isVisible) })),
    },
  };
}
