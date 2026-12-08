import { camelKeys } from "@/lib/camel";
import { API_URL } from "./laravel";

/** A published website, as visitors see it: the owner's last "Publish" and nothing newer. */
export type PublishedSection = {
  id: number;
  type: string;
  variant: string;
  content: Record<string, unknown>;
  settings: Record<string, boolean | number | string>;
};

export type PublishedPage = {
  key: string;
  slug: string;
  title: string;
  showInMenu: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  sections: PublishedSection[];
};

export type PublishedSite = {
  name: string;
  templateKey: string;
  mode: "light" | "dark";
  colors: Record<string, string>;
  title: string;
  tagline: string | null;
  logoPath: string | null;
  contact: { phone?: string; whatsapp?: string; email?: string; address?: string; hours?: string };
  social: { platform: string; url: string }[];
  pages: PublishedPage[];
  /** Where this site's pages live. Empty for a live site; the editor's preview sets it so links stay inside the preview. */
  basePath?: string;
};

export type SiteLookup = { kind: "site"; site: PublishedSite } | { kind: "missing" } | { kind: "down" };

/** Fetches a published website by its address name. Cached for a minute, so a busy site is cheap. */
export async function getPublishedSite(name: string): Promise<SiteLookup> {
  if (!/^[a-z0-9-]{3,30}$/.test(name)) return { kind: "missing" };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/sites/${name}`, { headers: { Accept: "application/json" }, next: { revalidate: 60, tags: [`site:${name}`] } });
  } catch {
    return { kind: "down" };
  }
  if (res.status === 404) return { kind: "missing" };
  if (!res.ok) return { kind: "down" };

  const body = await res.json().catch(() => null);
  if (!body?.data) return { kind: "down" };
  return { kind: "site", site: camelKeys<PublishedSite>(body.data) };
}

/** The page for the address path: "" is home, "about" is /about. */
export function findPage(site: PublishedSite, slug: string): PublishedPage | null {
  return site.pages.find((p) => p.slug === slug) ?? null;
}
