import { camelKeys } from "@/lib/camel";
import { API_URL } from "./laravel";
import type { PublishedProduct, PublishedSite } from "./sites";

/** The address a shared preview of a draft website lives at: /preview/<token>. */
export const SHARED_PREVIEW_PATH = "/preview";

export type SharedPreview = { kind: "site"; site: PublishedSite; expiresAt: string } | { kind: "gone" } | { kind: "down" };

/** The draft website behind a temporary link, exactly as it is now. Gone once the link has expired or been stopped. */
export async function getSharedPreview(token: string): Promise<SharedPreview> {
  if (!/^[A-Za-z0-9]{40}$/.test(token)) return { kind: "gone" };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/previews/${token}`, { headers: { Accept: "application/json" }, cache: "no-store" });
  } catch {
    return { kind: "down" };
  }
  if (res.status === 404) return { kind: "gone" };
  if (!res.ok) return { kind: "down" };

  const body = await res.json().catch(() => null);
  if (!body?.data) return { kind: "down" };

  const { expiresAt, products, ...site } = camelKeys<PublishedSite & { expiresAt: string; products: PublishedProduct[] }>(body.data);
  return { kind: "site", expiresAt, site: { ...site, name: site.name ?? "preview", basePath: `${SHARED_PREVIEW_PATH}/${token}`, products } };
}
