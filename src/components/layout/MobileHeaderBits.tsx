"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { rootCategories } from "@/lib/mock/categories";
import { HeaderSearch } from "./HeaderSearch";
import { SearchBar } from "./SearchBar";

/**
 * Phones: the search box sits in the header on every page except home,
 * where the banner already has search (with filters).
 */
export function MobileSearchRow() {
  const path = usePathname();
  if (path === "/") return null;

  return (
    <div className="pb-2.5 md:hidden">
      <Suspense fallback={<SearchBar id="site-search-mobile" />}>
        <HeaderSearch id="site-search-mobile" />
      </Suspense>
    </div>
  );
}

/** Category shortcuts under the header: phones and tablets, only where browsing (home and category pages). */
export function CategoryStrip() {
  const path = usePathname();
  if (path !== "/" && !path.startsWith("/c/")) return null;

  return (
    <nav aria-label="Categories" className="border-t border-line lg:hidden">
      <div className="container-x">
        <ul className="no-scrollbar -mx-1 flex snap-x gap-1 overflow-x-auto py-2">
          {rootCategories.map((c) => {
            const active = path === `/c/${c.slug}` || c.children.some((s) => path === `/c/${s.slug}`);
            return (
              <li key={c.id} className="snap-start">
                <Link
                  href={`/c/${c.slug}`}
                  className={
                    active
                      ? "flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-3.5 text-sm font-semibold text-white"
                      : "flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-sand px-3.5 text-sm font-medium text-ink-3 transition-colors hover:text-ink"
                  }
                >
                  <CategoryIcon name={c.icon} className="h-4 w-4 opacity-70" />
                  {c.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
