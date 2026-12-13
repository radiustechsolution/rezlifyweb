import type { NavChild, NavItem, PublishedPage, PublishedSite } from "@/lib/server/sites";
import { linkFor, slugHref } from "../anchor/helpers";
import { menuTree } from "./menuTree";

/** One link in the menu, ready to show. */
export type NavSub = { key: string; label: string; href: string; current: boolean; external: boolean; /** The icon the owner picked for the bottom bar. */ icon?: string; /** The key of the page, so a usual icon can be chosen. */ pageKey?: string };
export type NavLinkView = NavSub & { active: boolean; children: NavSub[] };
export type NavButtonView = { key: string; label: string; href: string; /** The address as the owner chose it, for designs that draw their own buttons. */ link: string; look: "filled" | "outline"; external: boolean };

const isExternal = (href: string) => /^https?:\/\//i.test(href);

/** A page, or a link anywhere, from what the owner set up. Nothing when the page it points to is gone. */
function sub(site: PublishedSite, page: PublishedPage, row: NavItem | NavChild): NavSub | null {
  if (row.kind === "page") {
    const target = site.pages.find((p) => p.key === row.page);
    if (!target) return null;
    return { key: row.id, label: row.label?.trim() || target.title, href: slugHref(site, target.slug), current: target.key === page.key, external: false, pageKey: target.key, icon: "icon" in row ? row.icon : undefined };
  }
  const label = row.label?.trim();
  if (!label || !row.link) return null;
  const href = linkFor(site, row.link);
  return { key: row.id, label, href, current: !isExternal(href) && href === slugHref(site, page.slug), external: isExternal(href), icon: "icon" in row ? row.icon : undefined };
}

/**
 * The menu the owner set up, or null when they have not, or when nothing in it can be shown any more (say the pages
 * it pointed to went with a change of design). Null means the menu made from the pages.
 */
export function customNav(site: PublishedSite, page: PublishedPage): { links: NavLinkView[]; buttons: NavButtonView[] } | null {
  const items = site.nav?.items;
  if (!items || items.length === 0) return null;

  const links: NavLinkView[] = [];
  const buttons: NavButtonView[] = [];
  for (const item of items) {
    if (item.kind === "button") {
      const label = item.label?.trim();
      if (!label || !item.link) continue;
      const href = linkFor(site, item.link);
      buttons.push({ key: item.id, label, href, link: item.link, look: item.style === "outline" ? "outline" : "filled", external: isExternal(href) });
      continue;
    }
    const children = (item.children ?? []).map((c) => sub(site, page, c)).filter((c): c is NavSub => c !== null);
    const own = sub(site, page, item);
    // A heading with no place of its own goes to its first page.
    const head = own ?? (children.length > 0 && item.label?.trim() ? { key: item.id, label: item.label.trim(), href: children[0].href, current: false, external: children[0].external } : null);
    if (!head) {
      links.push(...children.map((c) => ({ ...c, active: false, children: [] })));
      continue;
    }
    links.push({ ...head, active: children.some((c) => c.current), children });
  }

  return links.length === 0 && buttons.length === 0 ? null : { links, buttons };
}

/** The menu made from the pages, as the design has always done it. */
export function automaticLinks(site: PublishedSite, page: PublishedPage): NavLinkView[] {
  const view = (p: PublishedPage): NavSub => ({ key: p.key, label: p.title, href: slugHref(site, p.slug), current: p.key === page.key, external: false, pageKey: p.key });
  return menuTree(site.pages).map(({ page: p, children }) => {
    const kids = children.map(view);
    return { ...view(p), active: kids.some((k) => k.current), children: kids };
  });
}
