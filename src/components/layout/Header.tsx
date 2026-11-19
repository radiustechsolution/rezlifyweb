import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { HeaderAccount, type HeaderUser } from "./HeaderAccount";
import { HeaderNavLinks } from "./HeaderNav";
import { HeaderSearch } from "./HeaderSearch";
import { CategoryStrip, MobileHeaderActions, MobileSearchRow } from "./MobileHeaderBits";
import { SearchBar } from "./SearchBar";

export type { HeaderUser } from "./HeaderAccount";

/**
 * Phones: a slim bar with the logo, Saved and Messages, and search underneath.
 * Account and Sell live in the bottom tab bar, like an app.
 * Tablets and computers: logo, search, Hire (and Feed when on), account icons and Sell in one row.
 */
export function Header({ user, className }: { user?: HeaderUser | null; className?: string }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-line bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur-md supports-[backdrop-filter]:bg-card/85",
        className,
      )}
    >
      <div className="container-x">
        <div className="flex h-14 items-center gap-2 sm:gap-3 md:h-16 lg:gap-6">
          <Link href="/" aria-label={`${site.name} home`} className="shrink-0">
            <Logo />
          </Link>

          {/* Search: tablets and computers */}
          <Suspense fallback={<SearchBar className="hidden max-w-2xl flex-1 md:block" />}>
            <HeaderSearch className="hidden max-w-2xl flex-1 md:block" />
          </Suspense>

          <MobileHeaderActions />

          <div className="ml-auto hidden shrink-0 items-center gap-1.5 md:flex">
            <HeaderNavLinks />
            <HeaderAccount user={user} />
            <ButtonLink href="/sell" size="sm" variant="dark" className="ml-1.5 h-10 gap-1 px-4">
              Sell
            </ButtonLink>
          </div>
        </div>

        {/* Search: phones (not on home, where the banner has it) */}
        <MobileSearchRow />
      </div>

      <CategoryStrip />
    </header>
  );
}
