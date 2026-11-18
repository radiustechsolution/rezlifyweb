"use client";

import { useState } from "react";
import type { BusinessSubscription } from "@/lib/business";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
const naira = new Intl.NumberFormat("en-NG");

function when(iso: string) {
  return dateFmt.format(new Date(iso));
}

/** Days left in words: "today", "tomorrow", "in 5 days". */
function inDays(n: number) {
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  return `in ${n} days`;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // Copying isn't allowed here; they can still read it.
        }
      }}
      className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
      aria-label={`Copy ${label}`}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/**
 * The business owner's view of their paid time: when it ends, what happens next,
 * and how to renew by bank transfer until online payments are live.
 */
export function SubscriptionPanel({ sub, onChanged }: { sub: BusinessSubscription; onChanged: () => Promise<void> | void }) {
  const [paying, setPaying] = useState(false);
  const [payerName, setPayerName] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const { renewal } = sub;
  const needsAction = sub.state !== "active";

  const status = {
    active: {
      tone: "border-line bg-card",
      title: sub.isFreePeriod ? `Free until ${when(sub.endsAt)}` : `Active until ${when(sub.endsAt)}`,
      body: sub.isFreePeriod
        ? `After that, it's ₦${naira.format(renewal.feeNaira)} every ${renewal.periodMonths} months. We'll remind you before it ends.`
        : "We'll remind you before it ends.",
    },
    ending: {
      tone: "border-amber-500/40 bg-amber-500/10",
      title: `${sub.isFreePeriod ? "Your free months end" : "Your business account ends"} ${inDays(sub.daysLeft)}`,
      body: `It ends on ${when(sub.endsAt)}. Renew now to keep your business page and badge without a break.`,
    },
    grace: {
      tone: "border-amber-500/50 bg-amber-500/15",
      title: "Your business account has ended",
      body: `Your ads stay up until ${when(sub.graceEndsAt)}. After that they're hidden from buyers until you renew.`,
    },
    lapsed: {
      tone: "border-danger-500/40 bg-danger-50",
      title: "Your ads are hidden",
      body: "Buyers can't see your ads or business page right now. Nothing is deleted: renew and everything shows again once we confirm your payment.",
    },
  }[sub.state];

  async function sendPaid() {
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/me/business/renewal", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ payer_name: payerName.trim() || null, note: note.trim() || null }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(body.message ?? "We couldn't send that. Please try again.");
        return;
      }
      setPaying(false);
      await onChanged();
    } catch {
      setError("We couldn't send that. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="space-y-4">
      {/* Where they stand */}
      <div className={cn("rounded-[20px] border p-5", status.tone)}>
        <p className="font-extrabold">{status.title}</p>
        <p className="mt-1 text-sm text-ink-3">{status.body}</p>
      </div>

      {/* Waiting for us to confirm */}
      {sub.pendingRequest ? (
        <div className="rounded-[20px] border border-line bg-card p-5">
          <p className="flex items-center gap-2 font-bold">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-r-transparent" aria-hidden />
            We&apos;re confirming your payment
          </p>
          <p className="mt-1 text-sm text-muted">
            You told us you paid ₦{naira.format(sub.pendingRequest.amountNaira)} on {when(sub.pendingRequest.requestedAt)}. We&apos;ll email you as soon as
            it&apos;s confirmed, usually within a working day.
          </p>
        </div>
      ) : null}

      {sub.lastDeclined ? (
        <div className="rounded-[20px] border border-danger-500/30 bg-danger-50 p-5 text-sm">
          <p className="font-bold text-danger-600">We couldn&apos;t confirm your last payment</p>
          {sub.lastDeclined.reason ? <p className="mt-1 text-ink-3">{sub.lastDeclined.reason}</p> : null}
          <p className="mt-1 text-muted">If you have paid, reply to our email with your transfer receipt.</p>
        </div>
      ) : null}

      {/* How to renew */}
      {!sub.pendingRequest ? (
        <div className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-extrabold">Renew your business account</h2>
            <p className="text-sm text-muted">
              <span className="text-lg font-extrabold text-ink">₦{naira.format(renewal.feeNaira)}</span> for {renewal.periodMonths} months
            </p>
          </div>
          <p className="mt-1 text-sm text-muted">
            {needsAction ? "Pay by bank transfer, then tell us below." : "You can renew early. The new months are added after your current end date."}
          </p>

          {renewal.bank ? (
            <dl className="mt-4 divide-y divide-line rounded-2xl border border-line">
              {[
                { label: "Bank", value: renewal.bank.name, copy: false },
                { label: "Account number", value: renewal.bank.accountNumber, copy: true },
                { label: "Account name", value: renewal.bank.accountName, copy: false },
                { label: "Narration / reference", value: renewal.reference, copy: true },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                  <dt className="text-sm text-muted">{row.label}</dt>
                  <dd className="flex items-center gap-1 text-right text-sm font-bold">
                    <span className={row.label === "Account number" || row.label.startsWith("Narration") ? "font-mono tracking-wide" : ""}>{row.value}</span>
                    {row.copy ? <CopyButton value={row.value} label={row.label} /> : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 rounded-2xl bg-sand px-4 py-3 text-sm text-ink-3">
              Contact us for our bank details, and use <span className="font-mono font-bold">{renewal.reference}</span> as your transfer reference.
            </p>
          )}

          <p className="mt-3 text-xs text-muted">
            Put <span className="font-mono font-semibold text-ink">{renewal.reference}</span> in the transfer narration, so we can find your payment quickly.
          </p>

          {paying ? (
            <div className="mt-5 space-y-3">
              <div>
                <label htmlFor="payer-name" className="text-sm font-semibold">
                  Name on the account you paid from <span className="font-normal text-muted">(helps us find it)</span>
                </label>
                <input
                  id="payer-name"
                  value={payerName}
                  maxLength={120}
                  onChange={(e) => setPayerName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] outline-none focus:border-ink"
                />
              </div>
              <div>
                <label htmlFor="pay-note" className="text-sm font-semibold">
                  Anything else? <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="pay-note"
                  value={note}
                  maxLength={300}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Paid from my Opay account at 2pm"
                  className="mt-1.5 h-11 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] outline-none focus:border-ink"
                />
              </div>
              {error ? <p className="text-sm font-medium text-danger-600">{error}</p> : null}
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void sendPaid()}
                  disabled={sending}
                  className="inline-flex h-11 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {sending ? "Sending…" : "Send to Rezlify"}
                </button>
                <button type="button" onClick={() => setPaying(false)} className="inline-flex h-11 items-center justify-center rounded-[10px] px-5 text-sm font-semibold text-muted">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPaying(true)}
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white sm:w-auto"
            >
              I&apos;ve made the transfer
            </button>
          )}
        </div>
      ) : null}

      {sub.history.length ? (
        <div className="rounded-[20px] border border-line bg-card p-5">
          <h3 className="font-bold">Payments</h3>
          <ul className="mt-2 divide-y divide-line text-sm">
            {sub.history.map((h, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-muted">{h.paidAt ? when(h.paidAt) : "—"}</span>
                <span>
                  ₦{naira.format(h.amountNaira)} · {h.months} months
                  {h.periodEndsAt ? <span className="text-muted"> · until {when(h.periodEndsAt)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
