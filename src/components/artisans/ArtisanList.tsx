"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArtisanCard } from "@/components/artisans/ArtisanCard";
import { FilterSelect } from "@/components/ui/FilterSelect";
import type { ArtisanPage, ArtisanSummary } from "@/lib/artisans";
import { slugify, states } from "@/lib/mock/locations";
import { useNearState } from "@/lib/near-you";

type Where = { lat: string; lng: string } | { state: string; city: string } | null;

/** Where to look, from the address bar first, then the state this device picked for "Near you". */
function useWhere(): Where {
  const params = useSearchParams();
  const near = useNearState();
  const lat = params.get("lat");
  const lng = params.get("lng");
  if (lat && lng) return { lat, lng };
  const state = params.get("state");
  if (state) return { state, city: params.get("city") ?? "" };
  return near ? { state: near.slug, city: "" } : null;
}

function query(trade: string, where: Where, page: number, online = false): string {
  const q = new URLSearchParams({ trade, page: String(page) });
  if (online) q.set("online", "1");
  if (where && "lat" in where) {
    q.set("lat", where.lat);
    q.set("lng", where.lng);
  } else if (where) {
    q.set("state", where.state);
    if (where.city) q.set("city", where.city);
  }
  return q.toString();
}

/**
 * Artisans or professionals for one trade, closest first. People can share their location for the
 * most exact order, or pick a state and town. Trades that can be done online also get "Online only":
 * everyone who works online, anywhere in Nigeria. The choices go in the address bar, so the page can
 * be shared.
 */
export function ArtisanList({ trade, canOnline = false, professional = false }: { trade: string; canOnline?: boolean; professional?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const where = useWhere();
  const online = canOnline && params.get("online") === "1";
  const key = query(trade, where, 1, online);
  const people = professional ? "professionals" : "artisans";

  const [result, setResult] = useState<{ key: string; rows: ArtisanSummary[]; meta: ArtisanPage["meta"] | null; failed: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");

  // First page whenever the place changes.
  useEffect(() => {
    let current = true;
    fetch(`/api/artisans?${key}`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? (r.json() as Promise<ArtisanPage>) : Promise.reject()))
      .then((body) => current && setResult({ key, rows: body.data, meta: body.meta, failed: false }))
      .catch(() => current && setResult({ key, rows: [], meta: null, failed: true }));
    return () => {
      current = false;
    };
  }, [key]);

  // Back to page 1 when the place changes (adjusting state during render, not in an effect).
  const [pagedFor, setPagedFor] = useState(key);
  if (pagedFor !== key) {
    setPagedFor(key);
    setPage(1);
  }

  async function more() {
    const next = page + 1;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/artisans?${query(trade, where, next, online)}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as ArtisanPage;
      setResult((r) => (r && r.key === key ? { ...r, rows: [...r.rows, ...body.data], meta: body.meta } : r));
      setPage(next);
    } catch {
      // Leave the button so they can try again.
    } finally {
      setLoadingMore(false);
    }
  }

  function go(next: Record<string, string>, keepOnline = online) {
    const q = new URLSearchParams(next);
    if (keepOnline) q.set("online", "1");
    router.replace(q.toString() ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  /** Flip "Online only", keeping where they are. */
  function setOnline(on: boolean) {
    const keep: Record<string, string> = {};
    for (const k of ["lat", "lng", "state", "city"]) {
      const v = params.get(k);
      if (v) keep[k] = v;
    }
    go(keep, on);
  }

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setLocError("Your browser can't share your location. Pick your state and town instead.");
      return;
    }
    setLocating(true);
    setLocError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        go({ lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4) });
      },
      (err) => {
        setLocating(false);
        setLocError(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked for this site. Pick your state and town instead."
            : "We couldn't get your location. Pick your state and town instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  }

  const usingDevice = where !== null && "lat" in where;
  const stateSlug = where && "state" in where ? where.state : "";
  const citySlug = where && "state" in where ? where.city : "";
  const towns = states.find((s) => s.slug === stateSlug)?.cities ?? [];
  const loading = result === null || result.key !== key;
  const meta = loading ? null : result.meta;
  const rows = loading ? [] : result.rows;

  const placeName = meta?.city ?? meta?.state ?? null;
  const summary = !meta
    ? ""
    : meta.total === 0
      ? ""
      : online
        ? `${meta.total} working online across Nigeria, most trusted first`
        : usingDevice
        ? `${meta.total} found, closest to you first`
        : placeName
          ? `${meta.total} found in ${placeName}${meta.from === "town" ? ", closest first" : ""}`
          : `${meta.total} found across Nigeria`;

  return (
    <div>
      {/* Where to look */}
      <div className="rounded-[20px] border border-line bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <button
            type="button"
            onClick={locateMe}
            disabled={locating}
            className={
              usingDevice
                ? "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-ink px-5 text-[15px] font-semibold text-white disabled:opacity-60"
                : "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-card px-5 text-[15px] font-semibold hover:border-ink/30 disabled:opacity-60"
            }
          >
            {locating ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m3 11 18-8-8 18-2-8-8-2Z" />
              </svg>
            )}
            {locating ? "Finding you…" : usingDevice ? "Using your location" : "Use my location"}
          </button>

          <span className="hidden pb-3.5 text-sm text-muted lg:block">or</span>

          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <FilterSelect
              label="State"
              name="state"
              placeholder="Choose state"
              value={stateSlug}
              onChange={(v) => go(v ? { state: v } : {})}
              options={states.map((s) => ({ id: s.slug, label: s.name }))}
              anyOption="All Nigeria"
            />
            <FilterSelect
              label="Town"
              name="city"
              placeholder={stateSlug ? "Whole state" : "Choose a state first"}
              value={citySlug}
              onChange={(v) => go(v ? { state: stateSlug, city: v } : { state: stateSlug })}
              options={towns.map((t) => ({ id: slugify(t), label: t }))}
              anyOption={stateSlug ? "Whole state" : undefined}
              isDisabled={!stateSlug}
            />
          </div>
        </div>
        {locError ? <p className="mt-2 text-sm text-danger-600">{locError}</p> : null}
        {!locError && !usingDevice ? (
          <p className="mt-2.5 text-xs text-muted">
            Share your location to see who&apos;s closest{professional ? "" : " and who comes to you"}. We don&apos;t save it.
            {canOnline ? " People who work online show wherever they are." : ""}
          </p>
        ) : null}

        {canOnline ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4" role="group" aria-label="How they work">
            <button
              type="button"
              onClick={() => setOnline(false)}
              aria-pressed={!online}
              className={
                !online
                  ? "inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white"
                  : "inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-sm font-semibold text-ink-3 hover:text-ink"
              }
            >
              Everyone
            </button>
            <button
              type="button"
              onClick={() => setOnline(true)}
              aria-pressed={online}
              className={
                online
                  ? "inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white"
                  : "inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-sm font-semibold text-ink-3 hover:text-ink"
              }
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
              </svg>
              Online only
            </button>
            <span className="text-xs text-muted">Work with someone anywhere in Nigeria, through chat, calls and files.</span>
          </div>
        ) : null}
      </div>

      {/* Results */}
      <div className="mt-6">
        {summary ? <p className="mb-4 text-sm font-semibold">{summary}</p> : null}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="overflow-hidden rounded-[18px] border border-line bg-card">
                <div className="aspect-[4/3] animate-pulse bg-sand" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-sand" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-sand" />
                </div>
              </div>
            ))}
          </div>
        ) : result?.failed ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            We couldn&apos;t load {people} right now. Please refresh to try again.
          </p>
        ) : rows.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
            <h2 className="text-lg font-extrabold tracking-[-0.01em]">No one here yet</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              {online
                ? `No ${people} for this work online yet. Check back soon.`
                : stateSlug || usingDevice
                  ? `We don't have any ${people} for this near you yet.${canOnline ? " Try Online only, or" : " Try"} the whole state or all of Nigeria.`
                  : `We don't have any ${people} for this yet. Check back soon.`}
            </p>
            <p className="mt-5 text-sm">
              Do you do this work?{" "}
              <Link href={professional ? "/account/business?as=professional" : "/account/business?as=artisan"} className="font-semibold underline underline-offset-4">
                {professional ? "Join Rezlify as a professional" : "Become an artisan on Rezlify"}
              </Link>
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rows.map((a) => (
                <ArtisanCard key={a.slug} artisan={a} tradeSlug={trade} />
              ))}
            </div>
            {meta && page < meta.lastPage ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => void more()}
                  disabled={loadingMore}
                  className="inline-flex h-12 items-center rounded-[10px] border border-line-strong bg-card px-6 text-[15px] font-semibold hover:border-ink/30 disabled:opacity-60"
                >
                  {loadingMore ? "Loading…" : "Show more"}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
