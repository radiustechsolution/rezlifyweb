"use client";

import Link from "next/link";
import { useState } from "react";
import { disputeReasons, naira, type Booking } from "@/lib/bookings";
import { cn } from "@/lib/utils";

const DEV = process.env.NODE_ENV !== "production";

type MoneyAction = "invoice" | "pay" | "simulate-payment" | "done" | "confirm" | "dispute" | "refund";

const dark = "inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60";
const outline =
  "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/30 disabled:opacity-60";
const field = "w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none";

async function post(id: string, action: MoneyAction, body: object = {}) {
  let res: Response;
  try {
    res = await fetch(`/api/bookings/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("No internet connection. Please try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { data?: Booking; message?: string; errors?: Record<string, string[]> };
  if (!res.ok || !data.data) throw new Error(data.errors ? Object.values(data.errors)[0]?.[0] : data.message ?? "Something went wrong.");
  return { booking: data.data, message: data.message ?? "Saved." };
}

const dateTime = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/**
 * The money side of a booking: the artisan's price (invoice), paying into Rezlify, the job being
 * done, and the artisan being paid. Also reporting a problem and refunds.
 */
export function BookingMoney({ booking: b, onUpdated }: { booking: Booking; onUpdated: (b: Booking, message: string) => void }) {
  const [open, setOpen] = useState<"invoice" | "dispute" | "refund" | "confirm" | null>(null);
  const [busy, setBusy] = useState<MoneyAction | null>(null);
  const [error, setError] = useState("");
  const artisanView = b.viewer === "artisan";

  async function run(action: MoneyAction, body: object = {}) {
    setBusy(action);
    setError("");
    try {
      const { booking, message } = await post(b.id, action, body);
      setOpen(null);
      onUpdated(booking, message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  /** "I've paid": look again (the payment is confirmed in the background when it arrives). */
  async function refresh() {
    setBusy("pay");
    setError("");
    try {
      const res = await fetch(`/api/bookings/${b.id}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      const data = (await res.json()) as { data?: Booking };
      if (!res.ok || !data.data) throw new Error();
      onUpdated(data.data, data.data.status === "paid" ? "Payment received. Thank you!" : "We haven't received it yet. Transfers can take a few minutes.");
    } catch {
      setError("We couldn't check right now. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const showsAnything = b.invoice || b.can.invoice || b.can.receipt;
  if (!showsAnything) return null;

  return (
    <div className="space-y-3 border-t border-line px-4 py-4 text-sm sm:px-5">
      {b.invoice && open !== "invoice" ? <InvoiceView booking={b} /> : null}

      {/* Artisan: send or change the price. */}
      {b.can.invoice ? (
        open === "invoice" ? (
          <InvoiceForm booking={b} busy={busy === "invoice"} error={error} onCancel={() => setOpen(null)} onSend={(body) => void run("invoice", body)} />
        ) : (
          <div>
            {!b.invoice ? (
              <p className="mb-2 text-muted">Agree the price with the customer, then send it here. They pay Rezlify, and we hold the money until the job is done.</p>
            ) : (
              <p className="mb-2 text-muted">Waiting for the customer to pay. You can still change the price.</p>
            )}
            <button type="button" onClick={() => setOpen("invoice")} className={b.invoice ? outline : dark}>
              {b.invoice ? "Change the price" : "Send your price"}
            </button>
          </div>
        )
      ) : null}

      {/* Customer: pay. */}
      {b.can.pay ? (
        b.payment ? (
          <PayBox booking={b} busy={busy} onSimulate={() => void run("simulate-payment")} onRefresh={() => void refresh()} />
        ) : (
          <div>
            <button type="button" disabled={busy === "pay"} onClick={() => void run("pay")} className={cn(dark, "w-full sm:w-auto")}>
              {busy === "pay" ? "Getting account…" : `Pay ${naira(b.invoice?.customerTotal ?? 0)}`}
            </button>
            <p className="mt-2 text-xs text-muted">Your money is held by Rezlify. {b.shop.name} is only paid after you confirm the job is done.</p>
          </div>
        )
      ) : null}

      {/* Paid and held. */}
      {b.status === "paid" ? (
        <div className="rounded-xl bg-primary-soft px-3.5 py-3 text-brand-700">
          {artisanView ? (
            b.doneAt ? (
              <p>
                You marked the job done. You&apos;ll be paid when the customer confirms
                {b.releaseAt ? <>, or automatically on {dateTime.format(new Date(b.releaseAt))} if they report no problem</> : null}.
              </p>
            ) : (
              <p>Paid. The money is held by Rezlify. Do the job, then mark it done.</p>
            )
          ) : b.doneAt ? (
            <p>
              {b.shop.name} says the job is done. Confirm if you&apos;re happy
              {b.releaseAt ? <>, or report a problem before {dateTime.format(new Date(b.releaseAt))}. After that they&apos;re paid automatically</> : null}.
            </p>
          ) : (
            <p>Paid. We&apos;re holding your money until you confirm the job is done.</p>
          )}
        </div>
      ) : null}

      {b.status === "disputed" && b.dispute ? (
        <div className="rounded-xl bg-amber-100 px-3.5 py-3 text-amber-900">
          <p className="font-semibold">Problem reported: {b.dispute.reason}</p>
          <p className="mt-0.5 whitespace-pre-line">{b.dispute.description}</p>
          <p className="mt-1.5 text-xs">The money stays held while our team looks into it, usually within 2 working days. We&apos;ll email you both.</p>
        </div>
      ) : null}

      {b.dispute?.status === "resolved" && b.dispute.note ? (
        <p className="rounded-xl bg-sand px-3.5 py-2.5">
          <span className="block text-xs text-muted">Rezlify&apos;s decision</span>
          {b.dispute.note}
        </p>
      ) : null}

      {b.status === "completed" ? (
        <p className="rounded-xl bg-primary-soft px-3.5 py-2.5 text-brand-700">
          {artisanView ? `Done. ${naira(b.invoice?.artisanAmount ?? 0)} is on its way to your bank account.` : `Done. ${b.shop.name} has been paid.`}
          {b.refundedAmount ? ` ${naira(b.refundedAmount)} was refunded to the customer.` : null}
        </p>
      ) : null}
      {b.status === "refunded" ? (
        <p className="rounded-xl bg-sand px-3.5 py-2.5">
          {naira(b.refundedAmount ?? 0)} {artisanView ? "was refunded to the customer." : "is on its way back to the account you paid from."}
        </p>
      ) : null}

      {/* Report a problem / refund / confirm. */}
      {open === "dispute" ? (
        <DisputeForm busy={busy === "dispute"} error={error} onCancel={() => setOpen(null)} onSend={(body) => void run("dispute", body)} />
      ) : null}
      {open === "refund" || open === "confirm" ? (
        <div className="rounded-xl border border-line-strong p-3.5">
          <p className="font-semibold">
            {open === "refund"
              ? `Refund ${naira(b.invoice?.total ?? 0)} to ${b.customer.name}?`
              : `Pay ${b.shop.name} now?`}
          </p>
          <p className="mt-0.5 text-muted">
            {open === "refund"
              ? "Do this if you can't do the job. The customer gets the full price back and the booking closes."
              : "Only confirm once the job is done and you're happy. This can't be undone."}
          </p>
          {error ? <p className="mt-1.5 text-danger-600">{error}</p> : null}
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void run(open)}
              className={cn(dark, open === "refund" && "bg-danger-600")}
            >
              {busy ? "Saving…" : open === "refund" ? "Refund the customer" : "Yes, the job is done"}
            </button>
            <button type="button" onClick={() => setOpen(null)} className="px-3 font-semibold text-muted hover:text-ink">
              Back
            </button>
          </div>
        </div>
      ) : null}

      {open === null && (b.can.done || b.can.confirm || b.can.dispute || b.can.refund || b.can.receipt) ? (
        <div className="flex flex-wrap items-center gap-2">
          {b.can.done ? (
            <button type="button" disabled={busy === "done"} onClick={() => void run("done")} className={dark}>
              {busy === "done" ? "Saving…" : "The job is done"}
            </button>
          ) : null}
          {b.can.confirm ? (
            <button type="button" onClick={() => setOpen("confirm")} className={dark}>
              Confirm job done
            </button>
          ) : null}
          {b.can.dispute ? (
            <button type="button" onClick={() => setOpen("dispute")} className={outline}>
              Report a problem
            </button>
          ) : null}
          {b.can.receipt ? (
            <Link href={`/bookings/${b.id}/receipt`} className="px-2 font-semibold text-ink underline-offset-4 hover:underline">
              Receipt
            </Link>
          ) : null}
          {b.can.refund ? (
            <button type="button" onClick={() => setOpen("refund")} className="px-2 font-semibold text-danger-600 underline-offset-4 hover:underline">
              Can&apos;t do it? Refund
            </button>
          ) : null}
        </div>
      ) : null}
      {error && open === null ? <p className="text-danger-600">{error}</p> : null}
    </div>
  );
}

/* ------------------------------- the invoice ------------------------------- */

function InvoiceView({ booking: b }: { booking: Booking }) {
  const inv = b.invoice!;
  const artisanView = b.viewer === "artisan";
  return (
    <div className="rounded-xl border border-line">
      <p className="border-b border-line px-3.5 py-2 text-xs font-bold uppercase tracking-[0.1em] text-subtle">
        {artisanView ? "Your price" : `Price from ${b.shop.name}`}
      </p>
      <dl className="space-y-1.5 px-3.5 py-3">
        {inv.items.map((i, n) => (
          <div key={n} className="flex justify-between gap-4">
            <dt className="text-ink-3">{i.label}</dt>
            <dd className="shrink-0 font-medium tabular-nums">{naira(i.amount)}</dd>
          </div>
        ))}
        {inv.charge > 0 && !artisanView ? (
          <div className="flex justify-between gap-4 text-muted">
            <dt>Payment charge</dt>
            <dd className="tabular-nums">{naira(inv.charge)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4 border-t border-line pt-1.5 font-extrabold">
          <dt>{artisanView ? "Total" : "You pay"}</dt>
          <dd className="tabular-nums">{naira(artisanView ? inv.total : inv.customerTotal)}</dd>
        </div>
        {artisanView && inv.fee !== null ? (
          <>
            <div className="flex justify-between gap-4 text-muted">
              <dt>Rezlify fee</dt>
              <dd className="tabular-nums">−{naira(inv.fee)}</dd>
            </div>
            <div className="flex justify-between gap-4 font-semibold text-brand-700">
              <dt>You receive</dt>
              <dd className="tabular-nums">{naira(inv.artisanAmount ?? 0)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      {inv.note ? <p className="whitespace-pre-line border-t border-line px-3.5 py-2.5 text-ink-3">{inv.note}</p> : null}
    </div>
  );
}

type Line = { label: string; amount: string };

function InvoiceForm({
  booking: b,
  busy,
  error,
  onSend,
  onCancel,
}: {
  booking: Booking;
  busy: boolean;
  error: string;
  onSend: (body: { items: { label: string; amount: number }[]; note?: string }) => void;
  onCancel: () => void;
}) {
  const [lines, setLines] = useState<Line[]>(
    b.invoice?.items.map((i) => ({ label: i.label, amount: String(i.amount) })) ?? [{ label: `${b.trade.name}`, amount: "" }],
  );
  const [note, setNote] = useState(b.invoice?.note ?? "");
  const total = lines.reduce((sum, l) => sum + (Number(l.amount.replace(/[^\d]/g, "")) || 0), 0);
  const ready = lines.every((l) => l.label.trim().length >= 2 && Number(l.amount.replace(/[^\d]/g, "")) > 0);

  function set(n: number, patch: Partial<Line>) {
    setLines((list) => list.map((l, i) => (i === n ? { ...l, ...patch } : l)));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onSend({
          items: lines.map((l) => ({ label: l.label.trim(), amount: Number(l.amount.replace(/[^\d]/g, "")) })),
          note: note.trim() || undefined,
        });
      }}
      className="rounded-xl border border-line-strong p-3.5"
    >
      <p className="font-semibold">Your price</p>
      <p className="text-xs text-muted">One line per thing you charge for, e.g. sewing, materials, transport.</p>
      <div className="mt-3 space-y-2">
        {lines.map((l, n) => (
          <div key={n} className="flex items-center gap-2">
            <input
              value={l.label}
              maxLength={80}
              onChange={(e) => set(n, { label: e.target.value })}
              placeholder="e.g. Sewing: 2 senators"
              aria-label="What it's for"
              className={cn(field, "min-w-0 flex-1")}
            />
            <div className="relative w-32 shrink-0">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">₦</span>
              <input
                value={l.amount}
                inputMode="numeric"
                onChange={(e) => set(n, { amount: e.target.value.replace(/[^\d]/g, "").slice(0, 9) })}
                placeholder="0"
                aria-label="Amount in naira"
                className={cn(field, "pl-7 tabular-nums")}
              />
            </div>
            {lines.length > 1 ? (
              <button
                type="button"
                onClick={() => setLines((list) => list.filter((_, i) => i !== n))}
                aria-label="Remove line"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg text-muted hover:bg-sand hover:text-ink"
              >
                ×
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {lines.length < 20 ? (
        <button type="button" onClick={() => setLines((list) => [...list, { label: "", amount: "" }])} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">
          + Add a line
        </button>
      ) : null}

      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">Note (optional)</span>
        <textarea rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Ready 5 days after you pay." className={field} />
      </label>

      <div className="mt-3 flex items-center justify-between rounded-lg bg-sand px-3 py-2 font-extrabold">
        <span>Total</span>
        <span className="tabular-nums">{naira(total)}</span>
      </div>
      <p className="mt-1.5 text-xs text-muted">Rezlify&apos;s small fee comes off what you receive. You&apos;ll see the exact amount after sending.</p>

      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy || !ready} className={dark}>
          {busy ? "Sending…" : b.invoice ? "Send new price" : "Send price"}
        </button>
        <button type="button" onClick={onCancel} className="px-3 font-semibold text-muted hover:text-ink">
          Back
        </button>
      </div>
    </form>
  );
}

/* ---------------------------------- paying --------------------------------- */

function PayBox({ booking: b, busy, onSimulate, onRefresh }: { booking: Booking; busy: MoneyAction | null; onSimulate: () => void; onRefresh: () => void }) {
  const p = b.payment!;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(p.accountNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="rounded-xl bg-ink p-4 text-white">
      <p className="text-xs font-bold uppercase tracking-[0.1em] text-white/60">Transfer exactly</p>
      <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{naira(p.amount)}</p>
      <dl className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-white/60">Account number</dt>
          <dd className="flex items-center gap-2 font-bold tabular-nums tracking-wide">
            {p.accountNumber}
            <button type="button" onClick={() => void copy()} className="rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold hover:bg-white/25">
              {copied ? "Copied" : "Copy"}
            </button>
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-white/60">Bank</dt>
          <dd className="font-semibold">{p.bankName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-white/60">Name</dt>
          <dd className="text-right font-semibold">{p.accountName}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-white/70">
        This account is only for this booking{p.expiresAt ? ` and closes ${dateTime.format(new Date(p.expiresAt))}` : ""}. We confirm your payment automatically once it
        arrives.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy !== null} onClick={onRefresh} className="inline-flex h-9 items-center rounded-lg bg-white px-4 text-sm font-semibold text-ink disabled:opacity-60">
          {busy === "pay" ? "Checking…" : "I've paid, check"}
        </button>
        {DEV ? (
          <button type="button" disabled={busy !== null} onClick={onSimulate} className="inline-flex h-9 items-center rounded-lg bg-white/15 px-4 text-sm font-semibold disabled:opacity-60">
            {busy === "simulate-payment" ? "Paying…" : "Simulate payment (test only)"}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------- disputes -------------------------------- */

function DisputeForm({
  busy,
  error,
  onSend,
  onCancel,
}: {
  busy: boolean;
  error: string;
  onSend: (body: { reason: string; description: string }) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const ready = reason !== "" && description.trim().length >= 10;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSend({ reason, description: description.trim() });
      }}
      className="rounded-xl border border-line-strong p-3.5"
    >
      <p className="font-semibold">Report a problem</p>
      <p className="text-xs text-muted">The artisan won&apos;t be paid while our team looks into it. Talk to them first if you can; many problems are fixed that way.</p>
      <div className="mt-3 space-y-1.5">
        {disputeReasons.map((r) => (
          <label key={r.id} className="flex cursor-pointer items-center gap-2.5">
            <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="h-4 w-4 accent-[var(--color-ink)]" />
            {r.label}
          </label>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">What happened?</span>
        <textarea
          rows={3}
          value={description}
          maxLength={2000}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. I asked for long sleeves and got short sleeves."
          className={field}
        />
      </label>
      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy || !ready} className={dark}>
          {busy ? "Sending…" : "Report problem"}
        </button>
        <button type="button" onClick={onCancel} className="px-3 font-semibold text-muted hover:text-ink">
          Back
        </button>
      </div>
    </form>
  );
}
