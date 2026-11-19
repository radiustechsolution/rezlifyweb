"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { useUnreadCount } from "@/lib/chat";
import { rootCategories } from "@/lib/mock/categories";
import { useFeature } from "@/lib/features-client";
import { useSavedIds } from "@/lib/saved";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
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
  const feedOn = useFeature("feed");
  if (path !== "/" && !path.startsWith("/c/")) return null;

  return (
    <nav aria-label="Categories" className="border-t border-line lg:hidden">
      <div className="container-x">
        <ul className="no-scrollbar -mx-1 flex snap-x gap-1 overflow-x-auto py-2">
          {/* Home page only: services first, so phones see it without scrolling. Same look as the categories, plus a "New" tag. */}
          {path === "/" ? (
            <li className="snap-start">
              <Link
                href="/artisans"
                className="flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-sand px-3.5 text-sm font-medium text-ink-3 transition-colors hover:text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 opacity-70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5" />
                  <path d="M14.5 6.5 17 4l3 3-2.5 2.5" />
                </svg>
                Book an artisan
              </Link>
            </li>
          ) : null}
          {path === "/" && feedOn ? (
            <li className="snap-start">
              <Link
                href="/feed"
                className="flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-sand px-3.5 text-sm font-medium text-ink-3 transition-colors hover:text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 opacity-70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <rect x="4" y="4" width="16" height="16" rx="3" />
                  <path d="M8 9h8M8 13h8M8 17h5" />
                </svg>
                Feed
                <span className="rounded-full bg-brand-500 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-white">
                  New
                </span>
              </Link>
            </li>
          ) : null}
          {rootCategories.map((c) => {
            const active =
              path === `/c/${c.slug}` ||
              c.children.some((s) => path === `/c/${s.slug}`);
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

function HeaderIcon({
  href,
  label,
  badge,
  tone,
  active,
  children,
}: {
  href: string;
  label: string;
  badge?: number;
  tone: "danger" | "ink";
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={badge ? `${label} (${badge})` : label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-sand",
        active ? "bg-sand text-ink" : "text-ink-3",
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {children}
      </svg>
      {badge ? (
        <span
          className={cn(
            "absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-card",
            tone === "danger" ? "bg-danger-500" : "bg-ink",
          )}
        >
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </Link>
  );
}

/** Phones: Saved and Messages on the right of the top bar, one tap away from any page. */
export function MobileHeaderActions() {
  const path = usePathname();
  const user = useSession();
  const unread = useUnreadCount(user?.id ?? null);
  const saved = useSavedIds();

  return (
    <div className="ml-auto flex items-center gap-0.5 md:hidden">
      <HeaderIcon
        href="/saved"
        label="Saved items"
        badge={user && saved.ready ? saved.ids.size : 0}
        tone="ink"
        active={path.startsWith("/saved")}
      >
        <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z" />
      </HeaderIcon>
      <HeaderIcon
        href="/messages"
        label="Messages"
        badge={unread}
        tone="danger"
        active={path.startsWith("/messages")}
      >
        <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z" />
      </HeaderIcon>
    </div>
  );
}
