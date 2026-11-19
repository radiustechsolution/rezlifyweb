import type { Metadata } from "next";
import Link from "next/link";
import { tradeGroups } from "@/lib/trades";

export const metadata: Metadata = {
  title: "Book an artisan near you · Rezlify",
  description: "Barbers, tailors, plumbers, electricians, makeup artists, mechanics and more across Nigeria. See who's closest and who comes to you.",
  alternates: { canonical: "/artisans" },
};

/** Every trade, grouped. */
export default function ArtisansPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Book an artisan</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">What do you need done?</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">Pick a trade to see artisans closest to you, and who comes to you.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tradeGroups.map((g) => (
          <section key={g.slug} className="rounded-[20px] border border-line bg-card p-5">
            <h2 className="text-base font-extrabold">{g.name}</h2>
            <ul className="mt-3 divide-y divide-line">
              {g.trades.map((t) => (
                <li key={t.slug}>
                  <Link href={`/artisans/${t.slug}`} className="group flex items-center justify-between gap-3 py-2.5 text-sm font-medium text-ink-3 hover:text-ink">
                    {t.name}
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m6 3 5 5-5 5" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm text-muted">
        Do you do any of these?{" "}
        <Link href="/account/business?as=artisan" className="font-semibold text-ink underline underline-offset-4">
          Become an artisan on Rezlify
        </Link>
      </p>
    </div>
  );
}
