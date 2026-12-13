"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { MEET_HOME_HREF } from "@/lib/meet-host";
import { signOut, useSession } from "@/lib/session";
import { marketHref, studioHref, studioPathForPage } from "@/lib/studio-host";
import { Ico } from "../website/builder/icons";
import { useStudioTheme } from "./useStudioTheme";

const NAV = [
  ["Home", "/studio"],
  ["Websites", "/account/websites"],
  ["Galleries", "/account/website/galleries"],
  ["Audio", "/account/website/audio"],
  ["Books", "/account/website/books"],
  ["Orders", "/account/website/orders"],
  ["Enquiries", "/account/website/enquiries"],
  ["Earnings", "/account/website/earnings"],
] as const;

const iconButton = "flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand";

/**
 * The frame every Studio page sits in: a slim top bar and the builder's own look, with light and dark mode.
 * No marketplace header, search or footer. The one way out is "Back to Rezlify".
 */
export function StudioShell({ children }: { children: React.ReactNode }) {
  const [theme, toggleTheme] = useStudioTheme();
  const user = useSession();
  const path = usePathname();

  // The address bar may show the short form (/orders) or the page's own (/account/website/orders).
  const here = (page: string) => path === page || path === studioPathForPage(page);
  const first = (user?.name ?? "").trim().charAt(0).toUpperCase() || "R";

  const link = ([label, page]: readonly [string, string]) => (
    <Link key={page} href={studioHref(page)} aria-current={here(page) ? "page" : undefined} className={cn("shrink-0 rounded-[10px] px-3 py-1.5 text-sm font-semibold", here(page) ? "bg-brand-50 text-brand-600" : "text-muted hover:bg-sand hover:text-ink")}>
      {label}
    </Link>
  );

  return (
    <div className={cn("min-h-dvh bg-sand text-ink", theme === "dark" && "builder-dark")}>
      <header className="sticky top-0 z-30 border-b border-line bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href={studioHref("/studio")} className="flex shrink-0 items-center gap-2" aria-label="Rezlify Studio home">
            <LogoMark tone={theme === "dark" ? "dark" : "light"} className="size-7" title="Rezlify" />
            <span className="text-[17px] font-extrabold tracking-[-0.02em]">Studio</span>
          </Link>
          <nav aria-label="Studio" className="ml-4 hidden items-center gap-1 md:flex">{NAV.map(link)}</nav>

          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className={iconButton}>
              <Ico name={theme === "dark" ? "sun" : "moon"} />
            </button>
            <details className="relative">
              <summary aria-label="Your account" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white [&::-webkit-details-marker]:hidden">{first}</summary>
              <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-[14px] border border-line bg-card p-1.5 shadow-lift">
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
          </div>
        </div>
        <nav aria-label="Studio" className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">{NAV.map(link)}</nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
