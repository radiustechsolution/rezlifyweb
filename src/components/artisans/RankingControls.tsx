"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Star } from "@/components/artisans/Star";
import { FilterSelect } from "@/components/ui/FilterSelect";
import type { RankingLevel, RankingPage } from "@/lib/artisans";
import { slugify, states } from "@/lib/mock/locations";
import { useNearState } from "@/lib/near-you";
import { cn } from "@/lib/utils";

export type RankingRow = RankingPage["data"][number];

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

/**
 * Where and when a ranking is for, from the address bar (so it can be shared), falling back to
 * the state this device picked for "Near you". `query` is empty until enough is chosen.
 */
export function useRankingPlace() {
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

  const ready = level === "nigeria" || (level === "state" && !!stateSlug) || (level === "town" && !!stateSlug && !!citySlug);
  const q = new URLSearchParams({ level });
  if (level !== "nigeria") q.set("state", stateSlug);
  if (level === "town") q.set("city", citySlug);
  if (period) q.set("period", period);

  function go(next: Record<string, string | null>) {
    const merged = new URLSearchParams(params.toString());
    if (!merged.get("state") && stateSlug) merged.set("state", stateSlug);
    for (const [k, v] of Object.entries(next)) {
      if (v) merged.set(k, v);
      else merged.delete(k);
    }
    router.replace(merged.toString() ? `${pathname}?${merged}` : pathname, { scroll: false });
  }

  /** The same place and period as a query string, for links to other ranking pages. */
  function carry(): string {
    const c = new URLSearchParams({ level });
    if (stateSlug) c.set("state", stateSlug);
    if (citySlug) c.set("city", citySlug);
    if (period) c.set("period", period);
    return c.toString();
  }

  return { level, stateSlug, citySlug, period, query: ready ? q.toString() : "", go, carry };
}

/** Town / State / Nigeria, the period, and the state and town pickers. */
export function RankingControls({ place }: { place: ReturnType<typeof useRankingPlace> }) {
  const { level, stateSlug, citySlug, period, go } = place;
  const towns = states.find((s) => s.slug === stateSlug)?.cities ?? [];

  return (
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
  );
}

export const medal = [
  { ring: "ring-[#E8B100]", chip: "bg-[#FFF3C4] text-[#7A5A00]" },
  { ring: "ring-[#A7B0B8]", chip: "bg-[#EEF1F3] text-[#4A545C]" },
  { ring: "ring-[#C98A4B]", chip: "bg-[#F8E6D5] text-[#7A4A1C]" },
];

export function StarCount({ n, small = false }: { n: number; small?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF3C4] font-extrabold tabular-nums text-[#7A5A00]",
        small ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
      )}
    >
      <Star className={small ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {n}
    </span>
  );
}

export function RankThumb({ row: r, size }: { row: RankingRow; size: number }) {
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

/** "this month" / "in October 2026" / "in 2026" */
export function periodPhrase(meta: { isCurrent: boolean; periodKind: "month" | "year"; periodLabel: string }): string {
  return meta.isCurrent && meta.periodKind === "month" ? "this month" : `in ${meta.periodLabel}`;
}

export function HowRankingsWork() {
  return (
    <div className="mt-8 rounded-[20px] bg-sand px-5 py-4 text-sm text-ink-3">
      <p className="font-bold text-ink">How rankings work</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5">
        <li>One star for every job paid through Rezlify that the customer was happy with (no refund).</li>
        <li>The same customer can give the same artisan at most one star a month.</li>
        <li>Rankings start fresh on the 1st of every month. On a tie, whoever got there first is ahead.</li>
      </ul>
    </div>
  );
}
