import type { PublishedPage, PublishedSite } from "@/lib/server/sites";
import { slugHref } from "../anchor/helpers";
import { customNav, type NavLinkView, type NavSub } from "../hearth/navItems";

/** A button of the menu, in the shape SiteButton reads: its words, where it goes and how it looks. */
export type NavButtonData = { key: string; c: Record<string, string> };

/** Opens a link to another website in a new tab. */
export const ext = (p: { external: boolean }) => (p.external ? ({ target: "_blank", rel: "noopener noreferrer" } as const) : {});

/**
 * What the top bar of a design shows. When the owner has set up their menu, that; otherwise `own`, the pages the design
 * has always shown. A drop-down is shown as its pages one after another, since these designs have no drop-downs.
 * `buttons` is null when the owner has not set up a menu, which means the design's own button.
 */
export function navFor(site: PublishedSite, page: PublishedPage, own: PublishedPage[]): { links: NavSub[]; tree: NavLinkView[]; mobile: NavLinkView[]; buttons: NavButtonData[] | null } {
  const custom = customNav(site, page);
  const links: NavSub[] = custom
    ? custom.links.flatMap((l) => [{ key: l.key, label: l.label, href: l.href, current: l.current, external: l.external, icon: l.icon, pageKey: l.pageKey }, ...l.children])
    : own.map((p) => ({ key: p.key, label: p.title, href: slugHref(site, p.slug), current: p.key === page.key, external: false, pageKey: p.key }));
  return {
    links,
    tree: custom ? custom.links : links.map((l) => ({ ...l, active: false, children: [] })),
    mobile: links.map((l) => ({ ...l, active: false, children: [] })),
    buttons: custom ? custom.buttons.map((b) => ({ key: b.key, c: { label: b.label, link: b.link, btnStyle: b.look } })) : null,
  };
}
