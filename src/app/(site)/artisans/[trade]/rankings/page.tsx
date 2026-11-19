import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RankingBoard } from "@/components/artisans/RankingBoard";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { findTrade } from "@/lib/trades";

type Props = { params: Promise<{ trade: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trade = findTrade((await params).trade);
  if (!trade) return { title: "Not found" };
  return {
    title: `Top ${trade.name} this month · Rezlify rankings`,
    description: `The most booked ${trade.name.toLowerCase()} in your town, your state and across Nigeria, ranked by paid jobs customers were happy with.`,
    alternates: { canonical: `/artisans/${trade.slug}/rankings` },
  };
}

/** Rankings for one trade: town, state and Nigeria; this month, last month and this year. */
export default async function TradeRankingsPage({ params }: Props) {
  const trade = findTrade((await params).trade);
  if (!trade) notFound();

  return (
    <div className="container-x py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/artisans" className="hover:text-ink">
          Book an artisan
        </Link>
        <span aria-hidden> / </span>
        <Link href={`/artisans/${trade.slug}`} className="hover:text-ink">
          {trade.name}
        </Link>
        <span aria-hidden> / </span>
        <span>Rankings</span>
      </nav>
      <div className="mt-3 flex items-center gap-4">
        <TradeIcon trade={trade.slug} group={trade.group.slug} size="lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">Top {trade.name}</h1>
          <p className="mt-0.5 text-sm text-muted sm:text-base">Ranked by paid jobs customers were happy with.</p>
        </div>
      </div>

      <div className="mt-6 max-w-4xl">
        <Suspense fallback={null}>
          <RankingBoard trade={trade.slug} tradeName={trade.name} />
        </Suspense>
      </div>
    </div>
  );
}
