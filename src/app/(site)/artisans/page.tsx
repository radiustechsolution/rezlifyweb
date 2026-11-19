import type { Metadata } from "next";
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

      <div className="mt-6 sm:mt-8">
        <TradeDirectory />
      </div>
    </div>
  );
}
