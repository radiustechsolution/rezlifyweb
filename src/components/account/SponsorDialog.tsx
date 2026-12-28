"use client";

import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/format";
import { sponsorAd, type Reach, type SponsorPackage } from "@/lib/sponsor";
import type { MyListing } from "@/lib/my-listings";
import { cn } from "@/lib/utils";

/** Choose how many days, then pay. */
export function SponsorDialog({ ad, packages, onDone, onClose }: { ad: MyListing; packages: SponsorPackage[]; onDone: (note: string) => void; onClose: () => void }) {
  const [chosen, setChosen] = useState(packages[0]?.id);
  const [busy, setBusy] = useState(false);
  const [reach, setReach] = useState<Reach>((ad.sponsorReach as Reach) || "nation");
  const places: [Reach, string, string][] = [
    ["town", "My area", ad.location.city],
    ["state", "My state", ad.location.state],
    ["nation", "All Nigeria", "Everyone"],
  ];
  const [error, setError] = useState("");
  const pack = packages.find((p) => p.id === chosen) ?? packages[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  async function pay() {
    if (!pack) return;
    setBusy(true);
    setError("");
    try {
      const result = await sponsorAd(ad.id, pack.id, reach);
      if (result === "paid") onDone("Your ad is now sponsored.");
      else if (result === "waiting") onDone("We're still confirming your payment. Your ad will be sponsored as soon as it arrives.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-4 sm:items-center" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="sponsor-title" onClick={(e) => e.stopPropagation()} className="max-h-[calc(100dvh-2rem)] w-full max-w-sm animate-fade-up overflow-y-auto rounded-[20px] bg-card p-5 shadow-[var(--shadow-lift)]">
        <h2 id="sponsor-title" className="text-lg font-extrabold">
          Sponsor this ad
        </h2>
        <p className="mt-1 truncate text-sm text-muted">{ad.title}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          It shows in the Sponsored section as people browse. Days keep counting if you pause or sell it.
          {ad.sponsoredUntil ? " New days are added after the ones still running." : ""}
        </p>
        <p className="mt-4 text-xs font-bold">Where should it show?</p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Where it shows">
          {places.map(([value, label, hint]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={reach === value}
              onClick={() => setReach(value)}
              className={cn("rounded-[12px] border px-1.5 py-2 text-center", reach === value ? "border-ink ring-1 ring-ink" : "border-line-strong")}
            >
              <span className="block text-[13px] font-semibold">{label}</span>
              <span className="block truncate text-[11px] text-muted">{hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Same price for all three. {reach === "town" ? `Only people we know are in ${ad.location.city} see it, and they see it first.` : reach === "state" ? `People in ${ad.location.state} see it, ahead of nationwide ads.` : "Everyone sees it, after ads chosen for their own area."}
        </p>
        <p className="mt-4 text-xs font-bold">How long?</p>
        <div className="mt-2 space-y-2" role="radiogroup" aria-label="How long">
          {packages.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === pack?.id}
              onClick={() => setChosen(p.id)}
              className={cn("flex h-12 w-full items-center justify-between rounded-[12px] border px-4 text-[15px]", p.id === pack?.id ? "border-ink ring-1 ring-ink" : "border-line-strong")}
            >
              <span className="font-semibold">
                {p.days} {p.days === 1 ? "day" : "days"}
              </span>
              <span className="font-extrabold">{formatNaira(p.price * 100)}</span>
            </button>
          ))}
        </div>
        {error ? (
          <p role="alert" className="mt-3 rounded-xl bg-danger-50 px-3 py-2 text-sm font-medium text-danger-600">
            {error}
          </p>
        ) : null}
        <button type="button" disabled={busy || !pack} onClick={pay} className="mt-4 flex h-12 w-full items-center justify-center rounded-[10px] bg-ink text-[15px] font-semibold text-white disabled:opacity-60">
          {busy ? "Please wait…" : pack ? `Pay ${formatNaira(pack.price * 100)}` : "Pay"}
        </button>
        <button type="button" disabled={busy} onClick={onClose} className="mt-1 flex h-11 w-full items-center justify-center text-sm font-semibold text-muted">
          Cancel
        </button>
      </div>
    </div>
  );
}
