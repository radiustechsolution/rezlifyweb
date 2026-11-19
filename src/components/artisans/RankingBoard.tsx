"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Star, Trophy } from "@/components/artisans/Star";
import { ShieldCheck } from "@/components/ui/Badge";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { ordinal, type RankingLevel, type RankingPage } from "@/lib/artisans";
import { slugify, states } from "@/lib/mock/locations";
import { useNearState } from "@/lib/near-you";
import { cn } from "@/lib/utils";

type Row = RankingPage["data"][number];

const levels: { id: RankingLevel; label: string }[] = [
  { id: "town", label: "Town" },
  { id: "state", label: "State" },
  { id: "nigeria", label: "Nigeria" },
];

/** This month, last month and this year, in Lagos time. */
function periods(): { id: string; label: string }[] {
  const now = new Date(Date.now() + 60 * 60 * 1000); // Lagos is UTC+1 all year
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth(); // 0-based
  const last = m === 0 ? `${y - 1}-12` : `${y}-${String(m).padStart(2, "0")}`;
  return [
    { id: "", label: "This month" },
    { id: last, label: "Last month" },
    { id: "year", label: `${y}` },
  ];
}

const medal = [
  { ring: "ring-[#E8B100]", chip: "bg-[#FFF3C4] text-[#7A5A00]", name: "Gold" },
  { ring: "ring-[#A7B0B8]", chip: "bg-[#EEF1F3] text-[#4A545C]", name: "Silver" },
  { ring: "ring-[#C98A4B]", chip: "bg-[#F8E6D5] text-[#7A4A1C]", name: "Bronze" },
];

/**
 * Top artisans for one trade by stars: in a town, a state or all of Nigeria, this month, last
 * month or this year. The choices live in the address bar so a ranking can be shared.
 */
export function RankingBoard({ trade, tradeName }: { trade: string; tradeName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const near = useNearState();

  const stateSlug = params.get("state") ?? near?.slug ?? "";
  const citySlug = params.get("city") ?? "";
  const asked = params.get("level") as RankingLevel | null;
  const level: RankingLevel =
    asked && levels.some((l) => l.id === asked) ? asked : citySlug ? "town" : stateSlug ? "state" : "nigeria";
  const period = params.get("period") ?? "";

  // What we can ask for: town needs a town, state needs a state.
  const ready = level === "nigeria" || (level === "state" && stateSlug) || (level === "town" && stateSlug && citySlug);
  const q = new URLSearchParams({ trade, level });
  if (level !== "nigeria") q.set("state", stateSlug);
  if (level === "town") q.set("city", citySlug);
  if (period) q.set("period", period);
  const key = ready ? q.toString() : "";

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

  function go(next: Record<string, string | null>) {
    const merged = new URLSearchParams(params.toString());
    if (!merged.get("state") && stateSlug) merged.set("state", stateSlug);
    for (const [k, v] of Object.entries(next)) {
      if (v) merged.set(k, v);
      else merged.delete(k);
    }
    router.replace(merged.toString() ? `${pathname}?${merged}` : pathname, { scroll: false });
  }

  const towns = states.find((s) => s.slug === stateSlug)?.cities ?? [];
  const loading = !!key && (result === null || result.key !== key);
  const page = !loading && result?.key === key ? result.page : null;
  const rows = page?.data ?? [];
  const failed = !loading && !!key && result?.key === key && result.page === null;

  return (
    <div>
      <div className="rounded-[20px] border border-line bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl bg-sand p-1" role="tablist" aria-label="Where">
            {levels.map((l) => (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={level === l.id}
                onClick={() => go({ level: l.id })}
                className={cn(
                  "inline-flex h-9 flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors sm:flex-none",
                  level === l.id ? "bg-card text-ink shadow-[var(--shadow-card)]" : "text-muted hover:text-ink",
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto">
            {periods().map((p) => (
              <button
                key={p.id || "now"}
                type="button"
                onClick={() => go({ period: p.id || null })}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold",
                  period === p.id ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3 hover:border-ink/30",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {level !== "nigeria" ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <FilterSelect
              label="State"
              name="state"
              placeholder="Choose state"
              value={stateSlug}
              onChange={(v) => go({ state: v || null, city: null })}
              options={states.map((s) => ({ id: s.slug, label: s.name }))}
            />
            {level === "town" ? (
              <FilterSelect
                label="Town"
                name="city"
                placeholder={stateSlug ? "Choose town" : "Choose a state first"}
                value={citySlug}
                onChange={(v) => go({ city: v || null })}
                options={towns.map((t) => ({ id: slugify(t), label: t }))}
                isDisabled={!stateSlug}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-6">
        {!key ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {level === "town" ? "Pick a state and town to see who's on top there." : "Pick a state to see who's on top there."}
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
        ) : rows.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3C4] text-[#7A5A00]">
              <Trophy className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-lg font-extrabold tracking-[-0.01em]">The top spot is open</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              No {tradeName.toLowerCase()} has earned a star in {page?.meta.place ?? "this place"} {page?.meta.isCurrent && page.meta.periodKind === "month" ? "this month" : `in ${page?.meta.periodLabel ?? "this time"}`} yet.
              Every paid job a customer is happy with earns one.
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
                      <Thumb row={r} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{r.artisan.name}</span>
                        <span className="block truncate text-xs text-muted">{[r.artisan.city, r.artisan.state].filter(Boolean).join(", ")}</span>
                      </span>
                      <Stars n={r.stars} />
                    </Link>
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="mt-8 rounded-[20px] bg-sand px-5 py-4 text-sm text-ink-3">
        <p className="font-bold text-ink">How rankings work</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>One star for every job paid through Rezlify that the customer was happy with (no refund).</li>
          <li>The same customer can give the same artisan at most one star a month.</li>
          <li>Rankings start fresh on the 1st of every month. On a tie, whoever got there first is ahead.</li>
        </ul>
      </div>
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF3C4] px-2.5 py-1 text-sm font-extrabold tabular-nums text-[#7A5A00]">
      <Star className="h-3.5 w-3.5" />
      {n}
    </span>
  );
}

function Thumb({ row: r, size }: { row: Row; size: number }) {
  const src = r.artisan.coverUrl ?? r.artisan.owner.avatarUrl;
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-xl bg-sand" style={{ width: size, height: size }}>
      {src ? (
        <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center font-bold text-ink-3">{r.artisan.name.charAt(0)}</span>
      )}
    </span>
  );
}

function Podium({ row: r, place }: { row: Row; place: number }) {
  const m = medal[place];
  return (
    <li>
      <Link
        href={`/shops/${r.artisan.slug}`}
        className="flex h-full items-center gap-3 rounded-[20px] border border-line bg-card p-4 transition-[border-color,box-shadow] hover:border-ink/20 hover:shadow-[var(--shadow-card)] sm:flex-col sm:items-start"
      >
        <span className={cn("rounded-2xl ring-[3px] ring-offset-2 ring-offset-card", m.ring)}>
          <Thumb row={r} size={56} />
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
        <Stars n={r.stars} />
      </Link>
    </li>
  );
}
