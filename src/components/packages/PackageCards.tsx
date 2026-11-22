"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { buyPackage, changesLabel, days, PackageError, type ServicePackage } from "@/lib/packages";
import { naira } from "@/lib/bookings";
import { useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";

/**
 * On a business page: ready-made offers at a fixed price. Buying asks for a short note, then takes
 * the customer to their order to agree and pay. Owners see their own cards without Buy.
 */
export function PackageCards({ packages, shopName, isOwner }: { packages: ServicePackage[]; shopName: string; isOwner: boolean }) {
  const [buying, setBuying] = useState<ServicePackage | null>(null);
  if (!packages.length) return null;

  return (
    <section id="packages" aria-labelledby="packages-title" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="packages-title" className="text-lg font-extrabold">
            Packages
          </h2>
          <p className="mt-0.5 text-sm text-muted">Fixed price, no waiting for a quote. Your money is held until you accept the work.</p>
        </div>
        {isOwner ? (
          <a href="/account/packages" className="text-sm font-semibold text-ink-3 underline-offset-4 hover:text-ink hover:underline">
            Manage packages
          </a>
        ) : null}
      </div>

      <ul className={cn("mt-4 grid gap-3", packages.length > 1 && "sm:grid-cols-2", packages.length > 2 && "xl:grid-cols-3")}>
        {packages.map((p) => (
          <li key={p.id} className="flex flex-col rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-start gap-3">
              <TradeIcon trade={p.trade.slug} group={p.trade.group ?? ""} size="sm" className="!h-9 !w-9" />
              <div className="min-w-0 flex-1">
                <h3 className="font-extrabold leading-snug">{p.title}</h3>
                <p className="text-xs text-muted">{p.trade.name}</p>
              </div>
            </div>

            <p className="mt-3 text-2xl font-extrabold tabular-nums tracking-[-0.01em]">{naira(p.price)}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-3">{p.description}</p>

            <ul className="mt-3 space-y-1.5 text-sm">
              {p.includes.map((i) => (
                <li key={i} className="flex gap-2">
                  <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                  {i}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-1.5 text-xs font-semibold text-ink-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                  <circle cx="8" cy="8" r="6" />
                  <path d="M8 5v3l2 1.5" />
                </svg>
                Ready in {days(p.deliveryDays)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M13 8a5 5 0 1 1-1.5-3.5M13 3v2.5h-2.5" />
                </svg>
                {changesLabel(p.revisions)}
              </span>
            </div>

            <div className="mt-auto pt-5">
              {isOwner ? (
                <p className="text-xs text-muted">This is how customers see it.</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setBuying(p)}
                  className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3"
                >
                  Order for {naira(p.price)}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {buying ? <BuySheet pkg={buying} shopName={shopName} onClose={() => setBuying(null)} /> : null}
    </section>
  );
}

function BuySheet({ pkg: p, shopName, onClose }: { pkg: ServicePackage; shopName: string; onClose: () => void }) {
  const router = useRouter();
  const session = useSessionStatus();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
    };
  }, [busy, onClose]);

  async function order() {
    if (session !== "authenticated") {
      router.push(`/login?next=${encodeURIComponent(`${window.location.pathname}#packages`)}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await buyPackage(p.id, note.trim());
      router.push(`/account/bookings?tab=mine&booking=${res.data.id}`);
    } catch (e) {
      setError(e instanceof PackageError ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="buy-title" className="w-full max-w-lg overflow-hidden rounded-t-[24px] bg-card shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
        <div className="border-b border-line px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">{shopName}</p>
          <h2 id="buy-title" className="mt-0.5 text-lg font-extrabold">
            {p.title} · {naira(p.price)}
          </h2>
          <p className="text-sm text-muted">
            Ready {days(p.deliveryDays)} after you pay · {changesLabel(p.revisions).toLowerCase()}
          </p>
        </div>

        <div className="space-y-3 px-5 py-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">What should they know to start?</span>
            <textarea
              rows={4}
              value={note}
              maxLength={1500}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. My bakery is called Sweet Crumbs. I like warm browns and a friendly, simple style."
              className="w-full rounded-[12px] border border-line-strong bg-card px-3.5 py-3 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none"
            />
          </label>
          <ol className="space-y-1.5 rounded-xl bg-sand px-3.5 py-3 text-sm text-ink-3">
            <li>1. Next, you read the terms and pay. Rezlify holds your money.</li>
            <li>2. {shopName} starts, and hands the work over here within {days(p.deliveryDays)}.</li>
            <li>3. You accept it, or ask for a change. They&apos;re paid when you accept.</li>
          </ol>
          {error ? <p className="text-sm font-medium text-danger-600">{error}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} disabled={busy} className="inline-flex h-11 items-center rounded-[10px] px-4 text-sm font-semibold text-muted hover:text-ink">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void order()}
            disabled={busy || (session === "authenticated" && note.trim().length < 10)}
            className="inline-flex h-11 items-center rounded-[10px] bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-60"
          >
            {session !== "authenticated" ? "Sign in to order" : busy ? "Placing order…" : "Continue to pay"}
          </button>
        </div>
      </div>
    </div>
  );
}
