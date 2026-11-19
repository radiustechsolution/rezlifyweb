import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LeaderBoard } from "@/components/artisans/LeaderBoard";
import { Trophy } from "@/components/artisans/Star";

export const metadata: Metadata = {
  title: "Top artisans this month · Rezlify rankings",
  description:
    "The most trusted barbers, tailors, plumbers, electricians, makeup artists and more in your town, your state and across Nigeria, ranked by paid jobs customers were happy with.",
  alternates: { canonical: "/artisans/rankings" },
};

/** Who's on top in every trade, for a town, a state or all of Nigeria. */
export default function TopArtisansPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/artisans" className="hover:text-ink">
          Book an artisan
        </Link>
        <span aria-hidden> / </span>
        <span>Top artisans</span>
      </nav>
      <div className="mt-3 flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3C4] text-[#7A5A00] sm:h-16 sm:w-16">
          <Trophy className="h-7 w-7 sm:h-8 sm:w-8" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">Top artisans</h1>
          <p className="mt-0.5 text-sm text-muted sm:text-base">The leaders in every trade, ranked by paid jobs customers were happy with.</p>
        </div>
      </div>

      <div className="mt-6">
        <Suspense fallback={null}>
          <LeaderBoard />
        </Suspense>
      </div>
    </div>
  );
}
