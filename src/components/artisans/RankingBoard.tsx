"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  HowRankingsWork,
  RankingControls,
  RankThumb,
  StarCount,
  medal,
  periodPhrase,
  useRankingPlace,
  type RankingRow,
} from "@/components/artisans/RankingControls";
import { Trophy } from "@/components/artisans/Star";
import { ShieldCheck } from "@/components/ui/Badge";
import { ordinal, type RankingPage } from "@/lib/artisans";
import { cn } from "@/lib/utils";

/**
 * Top artisans for one trade by stars: in a town, a state or all of Nigeria, this month, last
 * month or this year. The choices live in the address bar so a ranking can be shared.
 */
export function RankingBoard({ trade, tradeName }: { trade: string; tradeName: string }) {
  const place = useRankingPlace();
  const key = place.query ? `trade=${trade}&${place.query}` : "";
  const [result, setResult] = useState<{ key: string; page: RankingPage | null } | null>(null);

  useEffect(() => {
    if (!key) return;
    let current = true;
    fetch(`/api/rankings?${key}`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? (r.json() as Promise<RankingPage>) : Promise.reject()))
      .then((page) => current && setResult({ key, page }))
      .catch(() => current && setResult({ key, page: null }));
    return () => {
      current = false;
    };
  }, [key]);

  const loading = !!key && (result === null || result.key !== key);
  const page = !loading && result?.key === key ? result.page : null;
  const rows = page?.data ?? [];
  const failed = !loading && !!key && result?.key === key && result.page === null;

  return (
    <div>
      <RankingControls place={place} />

      <div className="mt-6">
        {!key ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {place.level === "town" ? "Pick a state and town to see who's on top there." : "Pick a state to see who's on top there."}
          </p>
        ) : loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-sand" />
            ))}
          </div>
        ) : failed ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            We couldn&apos;t load the rankings. Please refresh to try again.
          </p>
        ) : rows.length === 0 && page ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3C4] text-[#7A5A00]">
              <Trophy className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-lg font-extrabold tracking-[-0.01em]">The top spot is open</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              No {tradeName.toLowerCase()} in {page.meta.place} has earned a star {periodPhrase(page.meta)} yet. Every paid job a customer is happy with earns one.
            </p>
            <p className="mt-5 text-sm">
              Do you do this work?{" "}
              <Link href="/account/business?as=artisan" className="font-semibold underline underline-offset-4">
                Become an artisan on Rezlify
              </Link>
            </p>
          </div>
        ) : page ? (
          <>
            <p className="mb-4 text-sm font-semibold">
              {page.meta.level === "nigeria" ? "Across Nigeria" : `In ${page.meta.place}`} ·{" "}
              {page.meta.isCurrent && page.meta.periodKind === "month" ? `${page.meta.periodLabel} so far` : page.meta.periodLabel}
            </p>
            <ol className="grid gap-3 sm:grid-cols-3">
              {rows.slice(0, 3).map((r, i) => (
                <Podium key={r.artisan.slug} row={r} place={i} />
              ))}
            </ol>
            {rows.length > 3 ? (
              <ol className="mt-4 overflow-hidden rounded-[20px] border border-line bg-card">
                {rows.slice(3).map((r) => (
                  <li key={r.artisan.slug} className="border-b border-line last:border-0">
                    <Link href={`/shops/${r.artisan.slug}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sand/60">
                      <span className="w-8 shrink-0 text-center text-sm font-extrabold tabular-nums text-muted">{r.rank}</span>
                      <RankThumb row={r} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{r.artisan.name}</span>
                        <span className="block truncate text-xs text-muted">{[r.artisan.city, r.artisan.state].filter(Boolean).join(", ")}</span>
                      </span>
                      <StarCount n={r.stars} />
                    </Link>
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        ) : null}
      </div>

      <HowRankingsWork />
    </div>
  );
}

function Podium({ row: r, place }: { row: RankingRow; place: number }) {
  const m = medal[place];
  return (
    <li>
      <Link
        href={`/shops/${r.artisan.slug}`}
        className="flex h-full items-center gap-3 rounded-[20px] border border-line bg-card p-4 transition-[border-color,box-shadow] hover:border-ink/20 hover:shadow-[var(--shadow-card)] sm:flex-col sm:items-start"
      >
        <span className={cn("rounded-2xl ring-[3px] ring-offset-2 ring-offset-card", m.ring)}>
          <RankThumb row={r} size={56} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold", m.chip)}>
            <Trophy className="h-3 w-3" />
            {ordinal(r.rank)}
          </span>
          <span className="mt-1 flex items-center gap-1 truncate font-extrabold">
            <span className="truncate">{r.artisan.name}</span>
            {r.artisan.owner.isVerified ? (
              <span className="shrink-0 text-brand-500" title="ID verified">
                <ShieldCheck className="h-4 w-4" />
              </span>
            ) : null}
          </span>
          <span className="block truncate text-xs text-muted">{[r.artisan.city, r.artisan.state].filter(Boolean).join(", ")}</span>
        </span>
        <StarCount n={r.stars} />
      </Link>
    </li>
  );
}
