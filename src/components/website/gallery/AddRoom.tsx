"use client";

import { PayWaiting } from "@/components/PayWaiting";
import { usePayPopup } from "@/lib/pay-popup";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { buyGalleryPack, fetchGalleryPacks, type Gallery, type GalleryPacks } from "@/lib/site-galleries";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

function day(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * More room for one project: the packs, what they cost and how long they last. Paying happens on Paystack,
 * and the person comes back to this page, where the payment is confirmed (see GalleriesWorkspace).
 */
export function AddRoom({ gallery, onClose }: { gallery: Gallery; onClose: () => void }) {
  const [packs, setPacks] = useState<GalleryPacks | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    fetchGalleryPacks()
      .then((p) => live && setPacks(p))
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load the packs."));
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      live = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const popup = usePayPopup();

  async function buy(key: string) {
    popup.clear();
    setBusy(key);
    setError("");
    try {
      const { url, reference } = await buyGalleryPack(gallery.id, key);
      await popup.pay(url, `${window.location.pathname}?pack=${reference}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't start the payment. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const running = gallery.packExpiresAt !== null && !gallery.packExpired;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="addroom-title" onClick={(e) => e.stopPropagation()} className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[24px] border border-line bg-card p-5 shadow-lift sm:rounded-[24px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="addroom-title" className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">Add room</h2>
            <p className="m-0 mt-1 text-[13px] text-muted">
              For <strong className="font-bold text-ink">{gallery.title}</strong> only. It holds {gallery.photoLimit} {gallery.photoLimit === 1 ? "picture" : "pictures"} now{running ? `, with room until ${day(gallery.packExpiresAt)}` : gallery.packExpired ? ", because its last pack ended" : " on the free plan"}.
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line-strong text-ink hover:bg-sand">
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>

        {error ? <p role="alert" className="mt-4 rounded-[12px] bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">{error}</p> : null}

        {popup.waiting && <div className="mt-4"><PayWaiting popup={popup} /></div>}

        {!packs && !error ? <p className="mt-6 text-center text-sm text-muted">Loading the packs…</p> : null}

        {packs ? (
          <>
            {!packs.enabled ? <p className="mt-4 rounded-[12px] bg-amber-100 px-3.5 py-2.5 text-sm font-semibold text-amber-900">Online payments are not switched on yet. Please check back soon.</p> : null}
            <ul className="m-0 mt-5 grid list-none gap-3 p-0">
              {packs.packs.map((p, i) => {
                const adds = running && p.photos <= gallery.photoLimit;
                return (
                  <li key={p.key} className={cn("flex items-center gap-3 rounded-[16px] border p-4", i === 1 ? "border-brand-500 bg-brand-50/60" : "border-line")}>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 flex flex-wrap items-center gap-2 text-[17px] font-extrabold">
                        {p.photos.toLocaleString("en-NG")} pictures
                        {i === 1 ? <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">Popular</span> : null}
                      </p>
                      <p className="m-0 mt-0.5 text-[12px] text-muted">
                        {adds ? `Adds ${p.months} months to what you have` : `For ${p.months} months, for this project`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!packs.enabled || busy !== null}
                      onClick={() => void buy(p.key)}
                      className="inline-flex h-11 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50"
                    >
                      {busy === p.key ? "Opening…" : naira(p.price)}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="m-0 mt-4 text-[12px] leading-relaxed text-muted">
              You pay once on Paystack. When the {packs.months} months end, the project goes back to {packs.freePhotos} pictures for new uploads. Nothing is deleted, and your clients can still open the gallery.
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}
