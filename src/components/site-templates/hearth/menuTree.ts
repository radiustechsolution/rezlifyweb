import type { PublishedPage } from "@/lib/server/sites";

export type MenuItem = { page: PublishedPage; children: PublishedPage[] };

/**
 * The pages shown in the menu, with the pages put under another page grouped beneath it.
 * A page whose parent is missing, hidden, left out of the menu or itself under another page simply shows at the top.
 */
export function menuTree(pages: PublishedPage[]): MenuItem[] {
  const inMenu = pages.filter((p) => p.showInMenu);
  const byKey = new Map(inMenu.map((p) => [p.key, p]));
  const parentOf = (p: PublishedPage) => {
    const parent = p.menuParent ? byKey.get(p.menuParent) : undefined;
    return parent && parent.key !== p.key && !parent.menuParent ? parent : undefined;
  };

  const items: MenuItem[] = [];
  const at = new Map<string, MenuItem>();
  for (const p of inMenu) {
    if (!parentOf(p)) {
      const item = { page: p, children: [] };
      items.push(item);
      at.set(p.key, item);
    }
  }
  for (const p of inMenu) {
    const parent = parentOf(p);
    if (parent) at.get(parent.key)?.children.push(p);
  }

  return items;
}
