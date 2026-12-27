"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReceiptCheck } from "@/components/receipts/ReceiptCheck";
import { naira } from "@/lib/bookings";
import { listingHref } from "@/lib/listing-url";
import { orderStatusLabel, type OrderReceipt as Receipt } from "@/lib/receipts";
import { useSessionStatus } from "@/lib/session";

const day = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** A digital receipt for a paid Buy now order. The seller's copy also shows the fee and what they receive. */
export function OrderReceipt({ id }: { id: string }) {
  const session = useSessionStatus();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent(`/orders/${id}/receipt`)}`);
    if (session !== "authenticated") return;
    void (async () => {
      try {
        const res = await fetch(`/api/orders/${id}/receipt`, { headers: { Accept: "application/json" }, cache: "no-store" });
        const body = (await res.json().catch(() => ({}))) as { data?: Receipt; message?: string };
        if (!res.ok || !body.data) throw new Error(res.status === 404 ? "There's no receipt for this order yet." : body.message ?? "");
        setReceipt(body.data);
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : "We couldn't load the receipt. Please try again.");
      }
    })();
  }, [session, id]);

  if (error) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-sm text-muted">{error}</p>
        <Link href={`/orders/${id}`} className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Back to the order
        </Link>
      </div>
    );
  }
  if (!receipt) return <p className="text-sm text-muted">Loading…</p>;

  const r = receipt;
  const sellerCopy = r.viewer === "seller";
  const status = orderStatusLabel[r.status];

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={`/orders/${id}`} className="text-sm font-semibold text-muted hover:text-ink">
          ← Order
        </Link>
        <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-card px-4 text-sm font-semibold">
          Print or save PDF
        </button>
      </div>

      <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] print:border-0 print:shadow-none">
        <header className="bg-ink px-5 py-5 text-white">
          <p className="text-lg font-extrabold tracking-[-0.02em]">Rezlify</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-white/60">Receipt{sellerCopy ? " · seller's copy" : ""}</p>
          <p className="mt-0.5 text-3xl font-extrabold tabular-nums">{naira(r.paid)}</p>
          <p className="mt-1 text-sm text-white/70">
            {r.reference} · {status?.text ?? r.status}
          </p>
        </header>

        <dl className="space-y-2 px-5 py-4 text-sm">
          <Row label="Seller" value={[r.seller.name, r.seller.place].filter(Boolean).join(" · ")} />
          <Row label="Buyer" value={r.buyer.name ?? ""} />
          <Row label="Delivery" value={r.delivery} />
          {r.paidAt ? <Row label="Paid" value={day.format(new Date(r.paidAt))} /> : null}
          {r.handedOverAt ? <Row label="Handed over" value={day.format(new Date(r.handedOverAt))} /> : null}
          {r.completedAt ? <Row label="Completed" value={day.format(new Date(r.completedAt))} /> : null}
          {sellerCopy && r.paidOutAt ? <Row label="Paid out" value={day.format(new Date(r.paidOutAt))} /> : null}
        </dl>

        <dl className="space-y-1.5 border-t border-dashed border-line-strong px-5 py-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="min-w-0 text-ink-3">
              {r.item.slug && r.item.id ? (
                <Link href={listingHref({ slug: r.item.slug, id: r.item.id })} className="underline-offset-4 hover:underline print:no-underline">
                  {r.item.title}
                </Link>
              ) : (
                r.item.title
              )}
              {r.quantity > 1 ? <span className="text-muted"> × {r.quantity}</span> : null}
            </dt>
            <dd className="shrink-0 tabular-nums">{naira(r.paid)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-2 font-extrabold">
            <dt>Paid</dt>
            <dd className="tabular-nums">{naira(r.paid)}</dd>
          </div>
          {r.refunded ? (
            <div className="flex justify-between gap-4 font-semibold text-danger-600">
              <dt>Refunded{r.refundedAt ? ` (${day.format(new Date(r.refundedAt))})` : ""}</dt>
              <dd className="tabular-nums">−{naira(r.refunded)}</dd>
            </div>
          ) : null}
          {sellerCopy && r.fee !== null && !r.refunded ? (
            <>
              <div className="flex justify-between gap-4 text-muted">
                <dt>Rezlify fee</dt>
                <dd className="tabular-nums">−{naira(r.fee)}</dd>
              </div>
              {r.processorFee ? (
                <div className="flex justify-between gap-4 text-muted">
                  <dt>Paystack charge</dt>
                  <dd className="tabular-nums">−{naira(r.processorFee)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 font-semibold text-brand-700">
                <dt>You receive</dt>
                <dd className="tabular-nums">{naira(r.sellerAmount ?? 0)}</dd>
              </div>
            </>
          ) : null}
        </dl>

        <ReceiptCheck reference={r.reference} code={r.verifyCode} url={r.verifyUrl} />

        <footer className="border-t border-line bg-sand px-5 py-3 text-xs text-muted">
          Paid through Rezlify Buy now. We held the money until the buyer got the item. Questions? Quote {r.reference}.
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
