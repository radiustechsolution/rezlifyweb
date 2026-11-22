"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Trophy } from "@/components/artisans/Star";
import { useFeature } from "@/lib/features-client";
import { cn } from "@/lib/utils";

const link = (active: boolean) =>
  cn(
    "flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors",
    active ? "bg-sand text-ink" : "text-ink-3 hover:bg-sand hover:text-ink",
  );

/** Tablets and computers: Hire, Top this month (and Feed, while staff have it on), next to the account icons. */
export function HeaderNavLinks() {
  const path = usePathname();
  const feedOn = useFeature("feed");
  const top = path === "/hire/rankings" || /^\/hire\/[^/]+\/rankings/.test(path);
  const hire = !top && (path.startsWith("/hire") || /^\/shops\/[^/]+\/book/.test(path));
  const feed = path === "/feed" || path.startsWith("/posts/");

  return (
    <>
      <Link href="/hire" aria-current={hire ? "page" : undefined} className={link(hire)}>
        <HireIcon className="h-5 w-5" />
        Hire
      </Link>
      <Link href="/hire/rankings" aria-current={top ? "page" : undefined} className={link(top)}>
        <Trophy className="h-[18px] w-[18px]" />
        Top this month
      </Link>
      {feedOn ? (
        <Link href="/feed" aria-current={feed ? "page" : undefined} className={link(feed)}>
          <FeedIcon className="h-5 w-5" />
          Feed
        </Link>
      ) : null}
    </>
  );
}

/** A spanner and screwdriver: getting work done. */
export function HireIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5" />
      <path d="M14.5 6.5 17 4l3 3-2.5 2.5" />
    </svg>
  );
}

export function FeedIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}
