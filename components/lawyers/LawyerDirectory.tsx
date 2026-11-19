"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LawyerCard } from "@/components/lawyers/LawyerCard";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { fetchLawyers, type LawyerPage, type LawyerPublic } from "@/lib/lawyers";
import { slugify, states } from "@/lib/mock/locations";
import { useNearState } from "@/lib/near-you";
import { cn } from "@/lib/utils";

const AREAS = [
  "Corporate and commercial",
  "Contracts and agreements",
  "Property and land",
  "Family and divorce",
  "Wills and estates",
  "Employment and labour",
  "Litigation and disputes",
  "Criminal defence",
  "Debt recovery",
  "Banking and finance",
  "Tax",
  "Intellectual property",
  "Technology and data protection",
  "Immigration",
  "Human rights",
  "Energy, oil and gas",
  "Maritime",
  "NGOs and charities",
];

/**
 * The Lawyers directory: verified lawyers, filtered by where you are, what you need help with,
 * and whether they consult online. Filters live in the address bar so the page can be shared.
 */
export function LawyerDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const near = useNearState();

  const state = params.get("state") ?? near?.slug ?? "";
  const city = params.get("city") ?? "";
  const area = params.get("area") ?? "";
  const online = params.get("online") === "1";
  const key = JSON.stringify({ state, city, area, online });

  const [result, setResult] = useState<{ key: string; rows: LawyerPublic[]; meta: LawyerPage["meta"] | null; failed: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);

  useEffect(() => {
    let live = true;
    const q = JSON.parse(key) as { state: string; city: string; area: string; online: boolean };
    fetchLawyers(q)
      .then((r) => live && setResult({ key, rows: r.data, meta: r.meta, failed: false }))
      .catch(() => live && setResult({ key, rows: [], meta: null, failed: true }));
    return () => {
      live = false;
    };
  }, [key]);

  const [pagedFor, setPagedFor] = useState(key);
  if (pagedFor !== key) {
    setPagedFor(key);
    setPage(1);
  }

  function go(next: Partial<{ state: string; city: string; area: string; online: boolean }>) {
    const v = { state, city, area, online, ...next };
    const q = new URLSearchParams();
    if (v.state) q.set("state", v.state);
    if (v.state && v.city) q.set("city", v.city);
    if (v.area) q.set("area", v.area);
    if (v.online) q.set("online", "1");
    router.replace(q.toString() ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  async function loadMore() {
    setMore(true);
    try {
      const r = await fetchLawyers({ state, city, area, online, page: page + 1 });
      setResult((x) => (x && x.key === key ? { ...x, rows: [...x.rows, ...r.data], meta: r.meta } : x));
      setPage((p) => p + 1);
    } catch {
      /* the button stays */
    } finally {
      setMore(false);
    }
  }

  const loading = result === null || result.key !== key;
  const rows = loading ? [] : result.rows;
  const meta = loading ? null : result.meta;
  const towns = states.find((s) => s.slug === state)?.cities ?? [];
  const chip = (on: boolean) =>
    cn("h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors", on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-3 hover:text-ink");

  return (
    <div>
      {/* Filters */}
      <div className="rounded-[20px] border border-line bg-card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <FilterSelect
            label="State"
            name="state"
            placeholder="Choose state"
            value={state}
            onChange={(v) => go({ state: v, city: "" })}
            options={states.map((s) => ({ id: s.slug, label: s.name }))}
            anyOption="All Nigeria"
          />
          <FilterSelect
            label="Town"
            name="city"
            placeholder={state ? "Whole state" : "Choose a state first"}
            value={city}
            onChange={(v) => go({ city: v })}
            options={towns.map((t) => ({ id: slugify(t), label: t }))}
            anyOption={state ? "Whole state" : undefined}
            isDisabled={!state}
          />
          <button type="button" onClick={() => go({ online: !online })} aria-pressed={online} className={cn(chip(online), "h-12 rounded-[12px] px-4")}>
            Consults online
          </button>
        </div>

        <p className="mt-4 text-xs font-semibold text-muted">What do you need help with?</p>
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" onClick={() => go({ area: "" })} className={chip(!area)}>
            Any
          </button>
          {AREAS.map((a) => (
            <button key={a} type="button" onClick={() => go({ area: a === area ? "" : a })} className={chip(a === area)}>
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="mt-6">
        {meta && meta.total > 0 ? (
          <p className="mb-4 text-sm font-semibold">
            {meta.total} verified lawyer{meta.total === 1 ? "" : "s"}
            {meta.city ?? meta.state ? ` for ${meta.city ?? meta.state}` : " across Nigeria"}
            {area ? ` · ${area}` : ""}
          </p>
        ) : null}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-[20px] bg-card" />
            ))}
          </div>
        ) : result?.failed ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">We couldn&apos;t load lawyers right now. Please refresh to try again.</p>
        ) : rows.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
            <h2 className="text-lg font-extrabold">No lawyers listed here yet</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              {state || area || online ? "Try All Nigeria, another area of practice, or lawyers who consult online." : "Verified lawyers will show here soon."}
            </p>
            <p className="mt-5 text-sm">
              Are you a lawyer?{" "}
              <Link href="/account/business?as=professional" className="font-semibold underline underline-offset-4">
                Get listed on Rezlify
              </Link>
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rows.map((l) => (
                <LawyerCard key={l.slug} lawyer={l} />
              ))}
            </div>
            {meta && page < meta.lastPage ? (
              <div className="mt-8 flex justify-center">
                <button type="button" onClick={() => void loadMore()} disabled={more} className="inline-flex h-12 items-center rounded-[10px] border border-line-strong bg-card px-6 text-[15px] font-semibold hover:border-ink/30 disabled:opacity-60">
                  {more ? "Loading…" : "Show more"}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
