"use client";

import Link from "next/link";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ListingCard } from "@/components/listing/ListingCard";
import { stateName } from "@/lib/near-you";
import { setViewerTown, useViewerPlace } from "@/lib/viewer-place";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type Pool = { ads: ListingSummary[]; every: number; size: number };
const NONE: Pool = { ads: [], every: 8, size: 4 };

// The blocks on one page share one request, so they can take turns without repeating an ad.
const cache = new Map<string, { at: number; pool: Promise<Pool> }>();

function load(query: string): Promise<Pool> {
  const hit = cache.get(query);
  if (hit && Date.now() - hit.at < 30_000) return hit.pool;
  const pool = fetch(`/api/sponsored${query}`, { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((b: { data: ListingSummary[]; every: number; size: number }) => ({ ads: b.data, every: b.every, size: b.size }))
    .catch(() => {
      cache.delete(query);
      return NONE;
    });
  cache.set(query, { at: Date.now(), pool });
  return pool;
}

export type SponsoredFor = { category?: string; q?: string };

function useSponsored({ category, q }: SponsoredFor): Pool & { loaded: boolean } {
  const { ready, state, town } = useViewerPlace();
  const params = new URLSearchParams();
  if (state) params.set("state", state);
  if (town) params.set("city", town);
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  const query = params.toString() ? `?${params}` : "";
  const [got, setGot] = useState<Pool | null>(null);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    void load(query).then((pool) => live && setGot(pool));
    return () => {
      live = false;
    };
  }, [ready, query]);

  return { ...(got ?? NONE), loaded: got !== null };
}

const towns = new Map<string, Promise<string[]>>();

/** "Showing for Ondo · your town": shown under a block so local ads can reach them. */
function Place() {
  const { state, town } = useViewerPlace();
  const [list, setList] = useState<{ state: string; towns: string[] }>({ state: "", towns: [] });

  useEffect(() => {
    if (!state) return;
    let live = true;
    if (!towns.has(state)) {
      towns.set(
        state,
        fetch(`/api/towns?state=${encodeURIComponent(state)}`, { headers: { Accept: "application/json" } })
          .then((r) => (r.ok ? r.json() : { towns: [] }))
          .then((b: { towns?: string[] }) => b.towns ?? [])
          .catch(() => []),
      );
    }
    void towns.get(state)!.then((t) => live && setList({ state, towns: t }));
    return () => {
      live = false;
    };
  }, [state]);

  if (!state || list.state !== state || !list.towns.length) return null;
  const known = list.towns.includes(town) ? town : "";

  return (
    <label className="mt-3 flex items-center gap-2 text-xs text-muted">
      <span>Your town in {stateName(state)}:</span>
      <select value={known} onChange={(e) => setViewerTown(state, e.target.value)} className="h-9 min-w-0 rounded-[8px] border border-line-strong bg-card px-2 text-base text-ink sm:text-xs">
        <option value="">Choose</option>
        {list.towns.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

function Block({ ads, first, className }: { ads: ListingSummary[]; first: boolean; className?: string }) {
  return (
    <section aria-label="Sponsored ads" className={cn("rounded-[20px] border border-line-strong bg-card p-3 sm:p-4", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-extrabold tracking-[-0.01em] sm:text-base">Sponsored</h3>
        <Link href="/account/ads" className="shrink-0 text-xs font-semibold text-muted underline-offset-4 hover:text-ink hover:underline">
          Put your ad here
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-4">
        {ads.map((l) => (
          <ListingCard key={l.id} listing={l} />
        ))}
      </div>
      {first ? <Place /> : null}
    </section>
  );
}

/**
 * The usual grid of ads with a Sponsored block after every few of them.
 * `before` is how many ads are already above this grid, so blocks further down show other sponsors.
 */
export function SponsoredGrid({
  listings,
  className,
  filter = {},
  before = 0,
  atTop = false,
  skip = 0,
  extra,
}: {
  listings: ListingSummary[];
  className?: string;
  filter?: SponsoredFor;
  before?: number;
  atTop?: boolean;
  /** How many blocks the page has already shown above this grid. */
  skip?: number;
  /** Something else to slip in after this many ads. */
  extra?: { after: number; node: ReactNode };
}) {
  const { ads, every, size } = useSponsored(filter);
  let next = skip + (before ? Math.max(1, Math.floor(before / every)) : 0);
  const take = () => {
    const slice = ads.slice(next * size, (next + 1) * size);
    next += 1;
    return slice;
  };
  const blocks = new Map<number, ListingSummary[]>();
  if (atTop) blocks.set(0, take());
  // Short lists still get one block, at the end.
  for (let at = Math.min(every, listings.length); at > 0 && at <= listings.length; at += every) {
    if (atTop && at < every) break;
    blocks.set(at, take());
  }
  let shownPlace = false;
  const block = (at: number) => {
    const slice = blocks.get(at);
    if (!slice?.length) return null;
    const first = !shownPlace && before === 0 && skip === 0;
    shownPlace = true;
    return <Block ads={slice} first={first} className="col-span-full" />;
  };

  return (
    <div className={cn("grid grid-flow-row-dense grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4", className)}>
      {block(0)}
      {listings.map((l, i) => (
        <Fragment key={l.id}>
          <ListingCard listing={l} priority={i < 4} />
          {extra && i + 1 === Math.min(extra.after, listings.length) ? <div className="col-span-full my-4 sm:my-8">{extra.node}</div> : null}
          {block(i + 1)}
        </Fragment>
      ))}
    </div>
  );
}

/** One block on its own (the ad page). */
export function SponsoredStrip({ filter, exclude }: { filter: SponsoredFor; exclude: string }) {
  const { ads, size } = useSponsored(filter);
  const shown = ads.filter((a) => a.id !== exclude).slice(0, size);
  return shown.length ? (
    <div className="mt-12">
      <Block ads={shown} first />
    </div>
  ) : null;
}

/** The spot under the home search: sponsored ads, or `otherwise` while nobody is sponsoring. */
export function SponsoredSpot({ otherwise }: { otherwise: ReactNode }) {
  const { ads, size, loaded } = useSponsored({});
  if (!loaded) return <div aria-hidden className="h-[150px] rounded-[20px] border border-line bg-card sm:h-[88px]" />;
  return ads.length ? <Block ads={ads.slice(0, size)} first /> : <>{otherwise}</>;
}

/** Shows its children only when sponsored ads have taken the spot under the search. */
export function WhenSponsored({ children }: { children: ReactNode }) {
  const { ads } = useSponsored({});
  return ads.length ? <>{children}</> : null;
}
