import type { PortfolioProject } from "@/lib/portfolio";
import type { SiteContent } from "@/lib/sites";

/**
 * The extra pages of a Services template website, besides its home:
 *   /services            every service, packages, how it works
 *   /services/{slug}     one service: what it is, photo, steps, reviews, questions, request form
 *   /about               the full story, numbers, reviews
 *   /work                every photo and project
 *   /contact             ways to reach them, the request form, areas served
 *   /work/{id}           one project
 * Shared by the server routes (to check a service exists) and the page itself.
 */

export type SvcView =
  | { kind: "services" }
  | { kind: "service"; slug: string }
  | { kind: "about" }
  | { kind: "work" }
  | { kind: "contact" }
  | { kind: "project"; project: PortfolioProject };

export const SVC_PAGES = ["services", "about", "work", "contact"] as const;
export type SvcPage = (typeof SVC_PAGES)[number];

/** "Deep Cleaning & Fumigation" → "deep-cleaning-fumigation". */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/g, "") || "service"
  );
}

type Trade = { slug: string; name: string };

/**
 * Their services with each one's page address: their own price list, else the trades on their
 * business page (in the owner's chosen order). Two services with the same name get -2, -3….
 */
export function serviceList(
  c: Pick<SiteContent, "offerings" | "picks">,
  trades: Trade[],
): { i: number | null; key: string; trade: string | null; title: string; text: string | null; price: number | null; from: boolean }[] {
  const seen = new Map<string, number>();
  const unique = (base: string) => {
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
  if (c.offerings.length) {
    return c.offerings.map((o, i) => ({ i, key: unique(slugify(o.title)), trade: null, title: o.title, text: o.description, price: o.price, from: o.from }));
  }
  const ids = c.picks?.services;
  const shown = ids ? (ids.map((id) => trades.find((t) => t.slug === id)).filter(Boolean) as Trade[]) : trades;
  return shown.map((t) => ({ i: null, key: unique(t.slug), trade: t.slug, title: t.name, text: null, price: null, from: false }));
}

/** The trades on a business page, main one first. */
export function tradesOf(artisan: { trade: Trade | null; extraTrades: Trade[] } | null | undefined): Trade[] {
  return [artisan?.trade, ...(artisan?.extraTrades ?? [])].filter((t): t is Trade => Boolean(t));
}
