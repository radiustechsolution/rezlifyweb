"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { MEET_HOME_HREF } from "@/lib/meet-host";
import { signOut, useSession } from "@/lib/session";
import { marketHref, studioHref, studioPathForPage } from "@/lib/studio-host";
import { StudioIcon } from "./studio-icons";
import { TeamBanner } from "./TeamBanner";
import { useActingAs } from "@/lib/team";
import { useStudioTheme } from "./useStudioTheme";

const NAV = [
  ["Home", "/studio", "home"],
  ["Products", "/account/products", "tag"],
  ["Orders", "/account/website/orders", "bag"],
  ["Enquiries", "/account/website/enquiries", "mail"],
  ["Earnings", "/account/website/earnings", "wallet"],
  ["Team", "/account/team", "users"],
] as const;

const iconButton = "flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand";

function AccountMenu({ first, placement }: { first: string; placement: "below" | "above" }) {
  const user = useSession();
  return (
    <details className="relative">
      <summary aria-label="Your account" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white [&::-webkit-details-marker]:hidden">{first}</summary>
      <div className={cn("absolute z-40 w-60 rounded-[14px] border border-line bg-card p-1.5 shadow-lift", placement === "below" ? "right-0 top-full mt-1.5" : "bottom-full left-0 mb-1.5")}>
        {user && (
          <div className="border-b border-line px-3 pb-2 pt-1.5">
            <p className="m-0 truncate text-sm font-bold">{user.name}</p>
            <p className="m-0 truncate text-[12px] text-muted">{user.email}</p>
          </div>
        )}
        <a href={MEET_HOME_HREF} target="_blank" rel="noopener" className="mt-1 block rounded-[8px] px-3 py-2 text-sm font-semibold hover:bg-sand">Video meetings</a>
        <a href={marketHref("/account")} className="block rounded-[8px] px-3 py-2 text-sm font-semibold hover:bg-sand">Back to Rezlify</a>
        <button type="button" onClick={() => void signOut().then(() => window.location.assign(studioHref("/studio/login")))} className="block w-full rounded-[8px] px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-sand">Sign out</button>
      </div>
    </details>
  );
}

/**
 * The frame every Studio page sits in: a sidebar on a computer, a slim top bar on a phone.
 * Light and dark mode, no marketplace header or footer. The one way out is "Back to Rezlify".
 */
export function StudioFrame({ children }: { children: React.ReactNode }) {
  const [theme, toggleTheme] = useStudioTheme();
  const user = useSession();
  const path = usePathname();
  const here = (page: string) => path === page || path === studioPathForPage(page);
  const first = (user?.name ?? "").trim().charAt(0).toUpperCase() || "R";
  const dark = theme === "dark";
  // On someone else's account, only what the role can open.
  const team = useActingAs();
  const nav = NAV.filter(([, page]) => !team || (page !== "/account/website/earnings" && (team.role === "manager" || (page !== "/account/website/orders" && page !== "/account/website/enquiries"))));

  const item = ([label, page, icon]: readonly [string, string, string], row: boolean) => (
    <Link
      key={page}
      href={studioHref(page)}
      aria-current={here(page) ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2.5 rounded-[10px] text-sm font-semibold",
        row ? "px-3 py-2.5" : "px-2 py-1.5 sm:px-3",
        here(page) ? "bg-brand-500/10 text-brand-500 [.builder-dark_&]:text-brand-400" : "text-muted hover:bg-sand hover:text-ink",
      )}
    >
      <StudioIcon name={icon} className={cn("size-[18px]", !row && "max-sm:hidden")} />
      {label}
    </Link>
  );

  const toggle = (
    <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} className={iconButton}>
      <StudioIcon name={dark ? "sun" : "moon"} className="size-5" />
    </button>
  );

  return (
    <div className={cn("min-h-dvh bg-card text-ink lg:flex", dark && "builder-dark")}>
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-card px-3 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Link href={studioHref("/studio")} className="mb-5 flex items-center gap-2 px-2" aria-label="Rezlify Studio home">
          <LogoMark tone={dark ? "dark" : "light"} className="size-7" title="Rezlify" />
          <span className="text-[17px] font-extrabold tracking-[-0.02em]">Studio</span>
        </Link>
        <nav aria-label="Studio" className="grid gap-1">{nav.map((n) => item(n, true))}</nav>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4">
          <AccountMenu first={first} placement="above" />
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-sm font-bold">{user?.name ?? "Your account"}</p>
          </div>
          {toggle}
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center gap-3 px-4">
            <Link href={studioHref("/studio")} className="flex items-center gap-2" aria-label="Rezlify Studio home">
              <LogoMark tone={dark ? "dark" : "light"} className="size-7" title="Rezlify" />
              <span className="text-[17px] font-extrabold tracking-[-0.02em]">Studio</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">{toggle}<AccountMenu first={first} placement="below" /></div>
          </div>
          <nav aria-label="Studio" className="flex gap-1 overflow-x-auto px-3 pb-2">{nav.map((n) => item(n, false))}</nav>
        </header>
        <TeamBanner />
        <main>{children}</main>
      </div>
    </div>
  );
}
