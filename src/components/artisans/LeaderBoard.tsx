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
} from "@/components/artisans/RankingControls";
import { Trophy } from "@/components/artisans/Star";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { ShieldCheck } from "@/components/ui/Badge";
import type { LeadersPage } from "@/lib/artisans";
import { cn } from "@/lib/utils";

/** The leaders of every trade for a town, a state or Nigeria: who's on top this month. */
export function LeaderBoard() {
  const place = useRankingPlace();
  const key = place.query;
  const [result, setResult] = useState<{ key: string; page: LeadersPage | null } | null>(null);

  useEffect(() => {
    if (!key) return;
    let current = true;
    fetch(`/api/rankings/leaders?${key}`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? (r.json() as Promise<LeadersPage>) : Promise.reject()))
      .then((page) => current && setResult({ key, page }))
      .catch(() => current && setResult({ key, page: null }));
    return () => {
      current = false;
    };
  }, [key]);

  const loading = !!key && (result === null || result.key !== key);
  const page = !loading && result?.key === key ? result.page : null;
  const trades = page?.data ?? [];
  const failed = !loading && !!key && result?.key === key && result.page === null;
  const carry = place.carry();

  return (
    <div>
      <RankingControls place={place} />

      <div className="mt-6">
        {!key ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {place.level === "town" ? "Pick a state and town to see who's on top there." : "Pick a state to see who's on top there."}
          </p>
        ) : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-[20px] bg-sand" />
            ))}
          </div>
        ) : failed ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            We couldn&apos;t load the rankings. Please refresh to try again.
          </p>
        ) : trades.length === 0 && page ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3C4] text-[#7A5A00]">
              <Trophy className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-lg font-extrabold tracking-[-0.01em]">Every top spot is open</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              No artisan in {page.meta.place} has earned a star {periodPhrase(page.meta)} yet. Every paid job a customer is happy with earns one.
            </p>
            {page.meta.level !== "nigeria" ? (
              <button
                type="button"
                onClick={() => place.go({ level: page.meta.level === "town" ? "state" : "nigeria" })}
                className="mt-5 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white"
              >
                {page.meta.level === "town" ? `See all of ${page.meta.state ?? "the state"}` : "See all of Nigeria"}
              </button>
            ) : null}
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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trades.map(({ trade, top }) => {
                const [first, ...rest] = top;
                return (
                  <section key={trade.slug} className="flex flex-col rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-center gap-2.5">
                      <TradeIcon trade={trade.slug} group={trade.group} size="sm" />
                      <h2 className="min-w-0 flex-1 truncate font-extrabold">{trade.name}</h2>
                      <Link href={`/artisans/${trade.slug}/rankings?${carry}`} className="shrink-0 text-xs font-semibold text-muted hover:text-ink">
                        See all →
                      </Link>
                    </div>

                    <Link href={`/shops/${first.artisan.slug}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-[#FFF8DC] p-3 transition-colors hover:bg-[#FFF3C4]">
                      <span className={cn("rounded-2xl ring-[3px] ring-offset-2 ring-offset-[#FFF8DC]", medal[0].ring)}>
                        <RankThumb row={first} size={52} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold", medal[0].chip, "bg-white/70")}>
                          <Trophy className="h-3 w-3" />
                          No. 1
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 font-extrabold">
                          <span className="truncate">{first.artisan.name}</span>
                          {first.artisan.owner.isVerified ? (
                            <span className="shrink-0 text-brand-500" title="ID verified">
                              <ShieldCheck className="h-4 w-4" />
                            </span>
                          ) : null}
                        </span>
                        <span className="block truncate text-xs text-[#5C4400]/70">{[first.artisan.city, first.artisan.state].filter(Boolean).join(", ")}</span>
                      </span>
                      <StarCount n={first.stars} />
                    </Link>

                    {rest.length ? (
                      <ol className="mt-2">
                        {rest.map((r) => (
                          <li key={r.artisan.slug}>
                            <Link href={`/shops/${r.artisan.slug}`} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-sand/70">
                              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold", medal[r.rank - 1]?.chip)}>
                                {r.rank}
                              </span>
                              <RankThumb row={r} size={32} />
                              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{r.artisan.name}</span>
                              <StarCount n={r.stars} small />
                            </Link>
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </section>
                );
              })}
            </div>
          </>
        ) : null}
      </div>

      <HowRankingsWork />
    </div>
  );
}
