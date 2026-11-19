import type { Metadata } from "next";
import Link from "next/link";
import { Trophy } from "@/components/artisans/Star";
import { TradeDirectory } from "@/components/artisans/TradeDirectory";

export const metadata: Metadata = {
  title: "Book an artisan near you · Rezlify",
  description: "Barbers, tailors, plumbers, electricians, makeup artists, mechanics and more across Nigeria. See who's closest and who comes to you.",
  alternates: { canonical: "/artisans" },
};

/** Every trade, as icon tiles grouped by kind of work. */
export default function ArtisansPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Book an artisan</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">What do you need done?</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">Pick a trade to see artisans closest to you, and who comes to you.</p>

      <Link
        href="/artisans/rankings"
        className="group mt-5 flex items-center gap-3 rounded-2xl bg-[#FFF8DC] px-4 py-3 text-[#5C4400] transition-colors hover:bg-[#FFF3C4] sm:inline-flex sm:pr-5"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE98F] text-[#7A5A00]">
          <Trophy className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-extrabold">Top artisans this month</span>
          <span className="block text-xs">See who&apos;s leading in your town, your state and Nigeria</span>
        </span>
        <span aria-hidden className="text-lg transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </Link>

      <div className="mt-6 sm:mt-8">
        <TradeDirectory />
      </div>
    </div>
  );
}
