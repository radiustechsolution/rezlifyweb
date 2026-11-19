import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArtisanList } from "@/components/artisans/ArtisanList";
import { findTrade } from "@/lib/trades";

type Props = { params: Promise<{ trade: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trade = findTrade((await params).trade);
  if (!trade) return { title: "Not found" };
  return {
    title: `${trade.name} near you · Book on Rezlify`,
    description: `Find a ${trade.name.toLowerCase()} close to you on Rezlify. See how far they are and who comes to you.`,
    alternates: { canonical: `/artisans/${trade.slug}` },
  };
}

/** One trade (e.g. Barber): artisans closest to the customer first. */
export default async function TradePage({ params }: Props) {
  const trade = findTrade((await params).trade);
  if (!trade) notFound();
  const others = trade.group.trades.filter((t) => t.slug !== trade.slug);

  return (
    <div className="container-x py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/artisans" className="hover:text-ink">
          Book an artisan
        </Link>
        <span aria-hidden> / </span>
        <span>{trade.group.name}</span>
      </nav>
      <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">{trade.name}</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">Closest to you first. Tap one to see their work and reviews.</p>

      <div className="mt-6">
        <Suspense fallback={null}>
          <ArtisanList trade={trade.slug} />
        </Suspense>
      </div>

      {others.length ? (
        <section className="mt-14 border-t border-line pt-8">
          <h2 className="text-lg font-extrabold">More in {trade.group.name}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {others.map((t) => (
              <Link
                key={t.slug}
                href={`/artisans/${t.slug}`}
                className="rounded-full border border-line-strong bg-card px-4 py-2 text-sm font-semibold text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
              >
                {t.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
