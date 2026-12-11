import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { items, linkFor, safeUrl, shopLink, text } from "../anchor/helpers";

/** One slide of a slider hero. */
export type Slide = { tag: string; title: string; text: string; label: string; icon: string; href: string; photo: string | null };

/** The owner's slides, or one slide made from the hero's own words when there are none yet. */
export function slidesFrom(c: Record<string, unknown>, site: PublishedSite): Slide[] {
  const own = items<{ tag?: string; title?: string; text?: string; label?: string; btnIcon?: string; link?: string; photo?: string }>(c).filter((s) => s.title);
  if (own.length > 0) return own.slice(0, 8).map((s) => ({ tag: s.tag ?? "", title: s.title ?? "", text: s.text ?? "", label: s.label ?? "", icon: s.btnIcon ?? "", href: linkFor(site, s.link), photo: safeUrl(s.photo) }));
  return [{ tag: text(c, "eyebrow"), title: text(c, "headline", "Shop our latest."), text: text(c, "intro"), label: text(c, "primaryLabel", "Shop now"), icon: "", href: shopLink(site), photo: safeUrl(c.photo) }];
}

/** Up to four products to show off: featured first, then ones on sale, then the rest. */
export function showcaseProducts(site: PublishedSite, count = 4): PublishedProduct[] {
  const rank = (p: PublishedProduct) => (p.featured ? 0 : p.compareAtPrice && p.compareAtPrice > p.price ? 1 : 2);
  return [...(site.products ?? [])].sort((a, b) => rank(a) - rank(b)).slice(0, count);
}

/** The rows an owner added for a look that has its own rows (promises, cards, steps, aisles). A starter's slide rows share the same list, so they are left out. */
export function plainRows<T extends Record<string, unknown>>(c: Record<string, unknown>): T[] {
  return items<T>(c).filter((r) => !("tag" in r));
}
