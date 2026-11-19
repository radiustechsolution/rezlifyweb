import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArtisanList } from "@/components/artisans/ArtisanList";
import { Trophy } from "@/components/artisans/Star";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { findTrade, sideOf } from "@/lib/trades";

type Props = { params: Promise<{ trade: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trade = findTrade((await params).trade);
  if (!trade) return { title: "Not found" };
  const pro = sideOf(trade.group) === "professional";
  return {
    title: pro ? `Hire a ${trade.name.toLowerCase()} · Rezlify` : `${trade.name} near you · Book on Rezlify`,
    description: pro
      ? `Hire a trusted ${trade.name.toLowerCase()} on Rezlify, online or near you. See their work, reviews and stars, and pay safely.`
      : `Find a ${trade.name.toLowerCase()} close to you on Rezlify. See how far they are and who comes to you.`,
    alternates: { canonical: `/artisans/${trade.slug}` },
  };
}

/** One trade (e.g. Barber): artisans closest to the customer first. */
export default async function TradePage({ params }: Props) {
  const trade = findTrade((await params).trade);
  if (!trade) notFound();
  const others = trade.group.trades.filter((t) => t.slug !== trade.slug);
  const pro = sideOf(trade.group) === "professional";
  const canOnline = trade.modes.includes("online");

  return (
    <div className="container-x py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/artisans" className="hover:text-ink">
          Hire
        </Link>
        <span aria-hidden> / </span>
        <Link href={pro ? "/artisans?side=professionals" : "/artisans"} className="hover:text-ink">
          {pro ? "Professionals" : "Artisans"}
        </Link>
        <span aria-hidden> / </span>
        <span>{trade.group.name}</span>
      </nav>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <TradeIcon trade={trade.slug} group={trade.group.slug} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">{trade.name}</h1>
          <p className="mt-0.5 text-sm text-muted sm:text-base">
            {canOnline
              ? "Near you or online from anywhere in Nigeria. Tap one to see their work and reviews."
              : "Closest to you first. Tap one to see their work and reviews."}
          </p>
        </div>
        <Link
          href={`/artisans/${trade.slug}/rankings`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#FFF3C4] px-4 text-sm font-bold text-[#7A5A00] transition-colors hover:bg-[#FFE98F]"
        >
          <Trophy className="h-4 w-4" />
          Top this month
        </Link>
      </div>

      <div className="mt-6">
        <Suspense fallback={null}>
          <ArtisanList trade={trade.slug} canOnline={canOnline} professional={pro} />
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
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-card pl-1.5 pr-4 text-sm font-semibold text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
              >
                <TradeIcon trade={t.slug} group={trade.group.slug} size="sm" className="!h-7 !w-7 !rounded-full" />
                {t.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
