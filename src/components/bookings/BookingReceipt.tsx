"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QrCode } from "@/components/ui/QrCode";
import { naira, statusLabel, type BookingReceipt as Receipt } from "@/lib/bookings";
import { useSessionStatus } from "@/lib/session";

const day = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** A digital receipt for a paid booking. The artisan's copy also shows the fee and what they receive. */
export function BookingReceipt({ id }: { id: string }) {
  const session = useSessionStatus();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent(`/bookings/${id}/receipt`)}`);
    if (session !== "authenticated") return;
    void (async () => {
      try {
        const res = await fetch(`/api/bookings/${id}/receipt`, { headers: { Accept: "application/json" }, cache: "no-store" });
        const body = (await res.json().catch(() => ({}))) as { data?: Receipt; message?: string };
        if (!res.ok || !body.data) throw new Error(res.status === 404 ? "There's no receipt for this booking yet." : body.message ?? "");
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
        <Link href="/account/bookings" className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Your bookings
        </Link>
      </div>
    );
  }
  if (!receipt) return <p className="text-sm text-muted">Loading…</p>;

  const r = receipt;
  const artisanCopy = r.viewer === "artisan";

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href="/account/bookings" className="text-sm font-semibold text-muted hover:text-ink">
          ← Bookings
        </Link>
        <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-card px-4 text-sm font-semibold">
          Print or save PDF
        </button>
      </div>

      <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] print:border-0 print:shadow-none">
        <header className="bg-ink px-5 py-5 text-white">
          <p className="text-lg font-extrabold tracking-[-0.02em]">Rezlify</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-white/60">Receipt{artisanCopy ? " · artisan's copy" : ""}</p>
          <p className="mt-0.5 text-3xl font-extrabold tabular-nums">{naira(r.paid)}</p>
          <p className="mt-1 text-sm text-white/70">
            {r.reference} · {statusLabel[r.status]?.text ?? r.status}
          </p>
        </header>

        <dl className="space-y-2 px-5 py-4 text-sm">
          <Row label="Service" value={r.trade} />
          <Row label="Artisan" value={[r.artisan.name, r.artisan.place].filter(Boolean).join(" · ")} />
          <Row label="Customer" value={r.customer.name ?? ""} />
          {r.paidAt ? <Row label="Paid" value={day.format(new Date(r.paidAt))} /> : null}
          {r.completedAt ? <Row label="Completed" value={day.format(new Date(r.completedAt))} /> : null}
        </dl>

        <dl className="space-y-1.5 border-t border-dashed border-line-strong px-5 py-4 text-sm">
          {r.items.map((i, n) => (
            <div key={n} className="flex justify-between gap-4">
              <dt className="text-ink-3">{i.label}</dt>
              <dd className="shrink-0 tabular-nums">{naira(i.amount)}</dd>
            </div>
          ))}
          {r.charge > 0 ? (
            <div className="flex justify-between gap-4 text-muted">
              <dt>Payment charge</dt>
              <dd className="tabular-nums">{naira(r.charge)}</dd>
            </div>
          ) : null}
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
          {artisanCopy && r.fee !== null ? (
            <>
              <div className="flex justify-between gap-4 text-muted">
                <dt>Rezlify fee</dt>
                <dd className="tabular-nums">−{naira(r.fee)}</dd>
              </div>
              <div className="flex justify-between gap-4 font-semibold text-brand-700">
                <dt>You receive</dt>
                <dd className="tabular-nums">{naira(r.artisanAmount ?? 0)}</dd>
              </div>
            </>
          ) : null}
        </dl>

        <section className="flex items-center gap-4 border-t border-dashed border-line-strong px-5 py-4">
          <QrCode value={r.verifyUrl} label={`QR code to check receipt ${r.reference}`} className="h-24 w-24 shrink-0" />
          <div className="min-w-0 text-xs leading-relaxed text-muted">
            <p className="text-sm font-bold text-ink">Check this receipt is real</p>
            <p className="mt-0.5">Scan the code, or go to {verifyHost(r.verifyUrl)}/verify and enter:</p>
            <p className="mt-1 break-all font-mono text-[13px] font-semibold tracking-wide text-ink">{r.verifyCode}</p>
          </div>
        </section>

        <footer className="border-t border-line bg-sand px-5 py-3 text-xs text-muted">
          Paid through Rezlify. We held the money until the job was done. Questions? Quote {r.reference}.
        </footer>
      </article>
    </div>
  );
}

/** "rezlify.com" from the verify link, for people typing it in. */
function verifyHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "rezlify.com";
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
