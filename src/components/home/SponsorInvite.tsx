"use client";

import Link from "next/link";
import { useSponsoring } from "@/lib/sponsor";
import { StudioInvite } from "./StudioInvite";

/**
 * The card under the home search. On phones it invites sellers to sponsor an ad; computers already
 * have that in the category menu, so they keep the Studio card here (phones reach Studio from Account).
 */
export function SponsorInvite() {
  const { loaded, packages } = useSponsoring();
  if (loaded && packages.length === 0) return <StudioInvite />;

  return (
    <>
      <StudioInvite className="hidden lg:block" />
      <section aria-label="Sponsor an ad" className="lg:hidden">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[20px] border border-line bg-card p-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:p-5">
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-brand-500 text-white sm:h-11 sm:w-11">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10v4h4l9 5V5L7 10H3ZM19 9.5a3.5 3.5 0 0 1 0 5M7 14l1.5 5.5H11L9.8 15" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold leading-snug tracking-[-0.01em] sm:text-base">Want more buyers to see your ad?</p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted sm:text-sm">Show it in your area, your state or all Nigeria.</p>
          </div>
          <Link
            href="/account/ads"
            className="col-span-2 inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3 sm:col-span-1 sm:h-11"
          >
            Sponsor an ad
          </Link>
        </div>
      </section>
    </>
  );
}
