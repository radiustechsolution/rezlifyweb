"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUnreadCount } from "@/lib/chat";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/**
 * The app-style bar at the bottom of the screen on phones: Home, Hire, Sell, Messages, Account.
 * Search lives in the header on every page, so it doesn't need a tab.
 * Hidden on screens that have their own bottom bar (an ad's Chat / Buy now, the sell form,
 * checkout) and inside an open chat, which is full screen.
 */

const HIDDEN = [/^\/item\//, /^\/sell/, /^\/checkout\//, /^\/messages\/\d+/, /^\/login/, /^\/verify-email/, /^\/forgot-password/, /^\/reset-password/, /^\/account\/ads\/[^/]+\/edit/];

export function useTabBarVisible(): boolean {
  const path = usePathname();
  return !HIDDEN.some((r) => r.test(path));
}

const icons = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19v-8.5Z" />
    </>
  ),
  hire: (
    <>
      <path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5" />
      <path d="M14.5 6.5 17 4l3 3-2.5 2.5" />
    </>
  ),
  messages: <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z" />,
  account: (
    <>
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.5 20c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
    </>
  ),
};

function Tab({ href, label, active, icon, badge }: { href: string; label: string; active: boolean; icon: React.ReactNode; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("relative flex flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-[11px] font-semibold", active ? "text-ink" : "text-subtle")}
    >
      <span className="relative">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.12 : 0} stroke="currentColor" strokeWidth={active ? 2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {icon}
        </svg>
        {badge ? (
          <span className="absolute -right-2 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white ring-2 ring-card">
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
      </span>
      {label}
    </Link>
  );
}

export function MobileTabBar() {
  const path = usePathname();
  const session = useSession();
  const unread = useUnreadCount(session?.id ?? null);
  const visible = useTabBarVisible();

  if (!visible) return null;

  const is = (prefix: string) => (prefix === "/" ? path === "/" : path.startsWith(prefix));

  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div aria-hidden className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md supports-[backdrop-filter]:bg-card/85 md:hidden"
      >
        <div className="mx-auto flex h-16 max-w-md items-stretch px-1">
          <Tab href="/" label="Home" active={is("/")} icon={icons.home} />
          <Tab href="/artisans" label="Hire" active={is("/artisans") || /^\/shops\/[^/]+\/book/.test(path)} icon={icons.hire} />

          {/* Sell: the main action, raised in the middle */}
          <Link href="/sell" className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-ink" aria-label="Post an ad">
            <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white shadow-[0_6px_16px_-4px_rgb(11_15_14/0.45)] ring-4 ring-card">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            Sell
          </Link>

          <Tab href="/messages" label="Messages" active={is("/messages")} icon={icons.messages} badge={unread} />
          <Tab
            href="/account"
            label="Account"
            active={is("/account") || is("/saved") || is("/orders") || is("/verify") || is("/admin")}
            icon={icons.account}
          />
        </div>
      </nav>
    </>
  );
}
