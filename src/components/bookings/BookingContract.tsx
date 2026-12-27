"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dueLabel, meetLabel, naira, statusLabel, type BookingContract as Contract } from "@/lib/bookings";
import { useSessionStatus } from "@/lib/session";

const at = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/**
 * The agreement between a customer and a professional: the quote and its terms, agreed by paying.
 * Both sides see the same page; the provider's copy also shows the fee and what they receive.
 */
export function BookingContract({ id }: { id: string }) {
  const session = useSessionStatus();
  const [contract, setContract] = useState<Contract | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent(`/bookings/${id}/contract`)}`);
    if (session !== "authenticated") return;
    void (async () => {
      try {
        const res = await fetch(`/api/bookings/${id}/contract`, { headers: { Accept: "application/json" }, cache: "no-store" });
        const body = (await res.json().catch(() => ({}))) as { data?: Contract; message?: string };
        if (!res.ok || !body.data) throw new Error(res.status === 404 ? "There's no agreement for this booking yet. It's made once the customer agrees to the terms and pays." : (body.message ?? ""));
        setContract(body.data);
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : "We couldn't load the agreement. Please try again.");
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
  if (!contract) return <p className="text-sm text-muted">Loading…</p>;

  const c = contract;
  const t = c.terms;
  const providerCopy = c.viewer === "provider";
  let n = 0;
  const next = () => ++n;
  const days = Math.round(c.releaseHours / 24);
  const reportWithin = c.releaseHours % 24 === 0 ? `${days} day${days === 1 ? "" : "s"}` : `${c.releaseHours} hours`;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href="/account/bookings" className="text-sm font-semibold text-muted hover:text-ink">
          ← Bookings
        </Link>
        <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-card px-4 text-sm font-semibold">
          Print or save PDF
        </button>
      </div>

      <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] print:border-0 print:shadow-none">
        <header className="border-b border-line px-6 py-6 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <p className="text-lg font-extrabold tracking-[-0.02em]">Rezlify</p>
            <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-bold text-ink-3">{statusLabel[c.status]?.text ?? c.status}</span>
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Service agreement</h1>
          <p className="mt-1 text-sm text-muted">
            {c.service} · {c.reference}
            {providerCopy ? " · provider's copy" : ""}
          </p>
        </header>

        {/* Who */}
        <section className="grid gap-4 border-b border-line px-6 py-5 text-sm sm:grid-cols-2 sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">Provider</p>
            <p className="mt-1 font-bold">{c.provider.business}</p>
            <p className="text-muted">{[c.provider.name, c.provider.place].filter(Boolean).join(" · ")}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">Customer</p>
            <p className="mt-1 font-bold">{c.customer.name}</p>
            <p className="text-muted">{meetLabel[c.mode]?.customer ?? ""}</p>
          </div>
        </section>

        {/* What */}
        <section className="space-y-5 border-b border-line px-6 py-5 text-sm sm:px-8">
          {t.scope ? (
            <Block n={next()} title="The work">
              <p className="whitespace-pre-line leading-relaxed text-ink-3">{t.scope}</p>
            </Block>
          ) : null}
          {t.deliverables.length ? (
            <Block n={next()} title="What the customer gets">
              <ul className="space-y-1.5">
                {t.deliverables.map((d) => (
                  <li key={d} className="flex gap-2.5">
                    <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                    <span className="text-ink-3">{d}</span>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}
          <Block n={next()} title="Timing and changes">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Finished by</dt>
                <dd className="font-semibold">
                  {t.dueOn ? dueLabel(t.dueOn) : "Not set"}
                  {t.overdue ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 print:hidden">Overdue</span> : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Rounds of changes included</dt>
                <dd className="font-semibold">{t.revisions === null ? "Not stated" : t.revisions === 0 ? "None" : t.revisions}</dd>
              </div>
            </dl>
          </Block>
          {t.excluded ? (
            <Block n={next()} title="Not included">
              <p className="whitespace-pre-line text-ink-3">{t.excluded}</p>
            </Block>
          ) : null}
        </section>

        {/* Price */}
        <section className="border-b border-line px-6 py-5 text-sm sm:px-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-subtle">Price</p>
          <dl className="space-y-1.5">
            {c.items.map((i, n) => (
              <div key={n} className="flex justify-between gap-4">
                <dt className="text-ink-3">{i.label}</dt>
                <dd className="shrink-0 tabular-nums">{naira(i.amount)}</dd>
              </div>
            ))}
            {c.charge > 0 ? (
              <div className="flex justify-between gap-4 text-muted">
                <dt>Payment charge</dt>
                <dd className="tabular-nums">{naira(c.charge)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-line pt-2 font-extrabold">
              <dt>Customer pays</dt>
              <dd className="tabular-nums">{naira(c.customerTotal)}</dd>
            </div>
            {providerCopy && c.fee !== null ? (
              <>
                <div className="flex justify-between gap-4 text-muted">
                  <dt>Rezlify fee</dt>
                  <dd className="tabular-nums">−{naira(c.fee)}</dd>
                </div>
                {c.processorFee ? (
                  <div className="flex justify-between gap-4 text-muted">
                    <dt>Paystack charge</dt>
                    <dd className="tabular-nums">−{naira(c.processorFee)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4 font-semibold text-brand-700">
                  <dt>Provider receives</dt>
                  <dd className="tabular-nums">{naira(c.providerAmount ?? 0)}</dd>
                </div>
              </>
            ) : null}
          </dl>
          {c.note ? <p className="mt-3 whitespace-pre-line rounded-xl bg-sand px-3.5 py-2.5 text-ink-3">{c.note}</p> : null}
        </section>

        {/* How it works */}
        <section className="border-b border-line px-6 py-5 text-sm sm:px-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-subtle">How the money works</p>
          <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-ink-3">
            <li>The customer pays Rezlify, and Rezlify holds the money. The provider isn&apos;t paid until the work is done.</li>
            <li>
              When the provider marks the work as handed over, the customer has {reportWithin} to confirm or report a problem. If they don&apos;t, the provider is paid
              automatically.
            </li>
            <li>If something is wrong, the customer reports a problem. The money stays held and Rezlify&apos;s team decides, using this agreement and the messages.</li>
            <li>If the provider can&apos;t do the work, they refund the customer in full.</li>
            <li>Changes to the work or the price after paying should be agreed in writing in Rezlify messages.</li>
          </ul>
        </section>

        {/* When */}
        <section className="px-6 py-5 text-sm sm:px-8">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {c.quotedAt ? <Stamp label="Quoted by the provider" value={at.format(new Date(c.quotedAt))} /> : null}
            <Stamp label="Terms agreed by the customer" value={at.format(new Date(c.acceptedAt))} />
            {c.paidAt ? <Stamp label="Paid" value={at.format(new Date(c.paidAt))} /> : null}
            {c.doneAt ? <Stamp label="Marked as handed over" value={at.format(new Date(c.doneAt))} /> : null}
            {c.completedAt ? <Stamp label="Completed" value={at.format(new Date(c.completedAt))} /> : null}
            {c.refundedAt ? <Stamp label="Refunded" value={at.format(new Date(c.refundedAt))} /> : null}
          </dl>
        </section>

        <footer className="border-t border-line bg-sand px-6 py-3 text-xs leading-relaxed text-muted sm:px-8">
          This agreement is between the provider and the customer. Rezlify holds the payment and helps if there&apos;s a problem, but isn&apos;t a party to the work.
          Questions? Quote {c.reference}.
        </footer>
      </article>
    </div>
  );
}

function Block({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 font-bold">{title}</p>
        {children}
      </div>
    </div>
  );
}

function Stamp({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
