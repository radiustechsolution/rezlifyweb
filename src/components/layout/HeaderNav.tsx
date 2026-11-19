"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Tablets and computers: the Feed link in the header, next to the account icons. */
export function HeaderFeedLink() {
  const path = usePathname();
  const active = path === "/feed" || path.startsWith("/posts/");

  return (
    <Link
      href="/feed"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors",
        active ? "bg-sand text-ink" : "text-ink-3 hover:bg-sand hover:text-ink",
      )}
    >
      <FeedIcon className="h-5 w-5" />
      Feed
    </Link>
  );
}

export function FeedIcon({ className, active }: { className?: string; active?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={active ? "currentColor" : "none"}
      fillOpacity={active ? 0.12 : 0}
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}
