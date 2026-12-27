"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChangeForm, DeliveryHistory, HandOverForm } from "@/components/bookings/BookingDelivery";
import { PayWaiting } from "@/components/PayWaiting";
import { disputeReasons, dueLabel, naira, type Booking, type BookingTerms } from "@/lib/bookings";
import { usePayPopup, type PayPopup } from "@/lib/pay-popup";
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

/** Where the customer lands after paying, so the page asks whether it arrived. */
const paidBack = (id: string) => `/account/bookings?tab=mine&booking=${id}&paid=1`;

const dateTime = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/**
 * The money side of a booking: the artisan's price (invoice), paying into Rezlify, the job being
 * done, and the artisan being paid. Also reporting a problem and refunds.
 */
export function BookingMoney({ booking: b, onUpdated }: { booking: Booking; onUpdated: (b: Booking, message: string) => void }) {
  const [open, setOpen] = useState<"invoice" | "dispute" | "refund" | "confirm" | "handover" | "changes" | null>(null);
  const [busy, setBusy] = useState<MoneyAction | null>(null);
  const [error, setError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const artisanView = b.viewer === "artisan";
  // Paying agrees to the terms, so the customer ticks first (once per quote).
  const mustAgree = Boolean(b.terms && !b.terms.acceptedAt);
  // Online work (and any professional's) is handed over through Rezlify rather than just marked done.
  const handsOver = b.mode === "online" || b.termsRequired;
  const delivered = b.deliveries.length > 0;
  const popup = usePayPopup();

  async function run(action: MoneyAction, body: object = {}) {
    setBusy(action);
    setError("");
    try {
      const { booking, message } = await post(b.id, action, body);
      setOpen(null);
      onUpdated(booking, message);
      // On Paystack the payment window opens straight away.
      if (action === "pay" && booking.payment?.payUrl) await popup.pay(booking.payment.payUrl, paidBack(booking.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  // Just back from paying: look once, rather than wait for the notice.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("paid") === "1" && q.get("booking") === b.id && b.can.pay) void refresh();
    // Only when this booking first shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** "I've paid": look again (the payment is confirmed in the background when it arrives). */
  async function refresh() {
    setBusy("pay");
    setError("");
    try {
      const res = await fetch(`/api/bookings/${b.id}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      const data = (await res.json()) as { data?: Booking };
      if (!res.ok || !data.data) throw new Error();
      onUpdated(data.data, data.data.status === "paid" ? "Payment received. Thank you!" : "We haven't received it yet. It can take a few minutes.");
    } catch {
      setError("We couldn't check right now. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const showsAnything = b.invoice || b.can.invoice || b.can.receipt || ["accepted", "quoted", "paid", "disputed"].includes(b.status);
  if (!showsAnything) return null;

  return (
    <div className="space-y-3 border-t border-line px-4 py-4 text-sm sm:px-5">
      {b.invoice && open !== "invoice" ? <InvoiceView booking={b} /> : null}
      {b.terms && open !== "invoice" ? <TermsView terms={b.terms} viewer={b.viewer} /> : null}
      <DeliveryHistory booking={b} />

      {/* Artisan: send or change the price. */}
      {b.can.invoice ? (
        open === "invoice" ? (
          <InvoiceForm booking={b} busy={busy === "invoice"} error={error} onCancel={() => setOpen(null)} onSend={(body) => void run("invoice", body)} />
        ) : (
          <div>
            {!b.invoice ? (
              <p className="mb-2 text-muted">
                {b.termsRequired
                  ? "Ready to price it? Send your quote: the price, what's included and when it'll be ready. Once they agree and pay, it's your agreement, and we hold the money until you hand over."
                  : "Ready to price it? Send it here. They pay Rezlify, and we hold the money until the job is done."}
              </p>
            ) : (
              <p className="mb-2 text-muted">Waiting for the customer to pay. You can still change the price.</p>
            )}
            {/* A new request: talking comes first (Discuss is the main button), so the quote is secondary. */}
            <button type="button" onClick={() => setOpen("invoice")} className={b.invoice || b.status === "requested" ? outline : dark}>
              {b.invoice ? (b.termsRequired ? "Change the quote" : "Change the price") : b.termsRequired ? "Send your quote" : "Send your price"}
            </button>
          </div>
        )
      ) : null}

      {/* Customer: still talking it through, no price yet. */}
      {!artisanView && b.status === "accepted" && !b.invoice ? (
        <p className="text-muted">{b.shop.name} is talking it through with you. Once you agree the details, they&apos;ll send a quote here, and you only pay when you accept it.</p>
      ) : null}

      {/* Customer: pay. */}
      {b.can.pay ? (
        b.payment ? (
          b.payment.method === "paystack" && b.payment.payUrl ? (
            <PaystackBox booking={b} popup={popup} busy={busy} onRefresh={() => void refresh()} />
          ) : (
            <PayBox booking={b} busy={busy} onSimulate={() => void run("simulate-payment")} onRefresh={() => void refresh()} />
          )
        ) : (
          <div>
            {mustAgree ? (
              <label className="mb-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-line-strong px-3.5 py-3">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-ink)]" />
                <span>
                  I&apos;ve read the price and the terms above, and I agree to them. <span className="text-muted">Once you pay, this is your agreement with {b.shop.name}.</span>
                </span>
              </label>
            ) : null}
            <button
              type="button"
              disabled={busy === "pay" || (mustAgree && !agreed)}
              onClick={() => void run("pay", mustAgree ? { accept_terms: true } : {})}
              className={cn(dark, "w-full sm:w-auto")}
            >
              {busy === "pay" ? "Opening payment…" : mustAgree ? `Agree and pay ${naira(b.invoice?.customerTotal ?? 0)}` : `Pay ${naira(b.invoice?.customerTotal ?? 0)}`}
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
                {delivered ? "You handed over the work." : "You marked the job done."} You&apos;ll be paid when the customer {delivered ? "accepts" : "confirms"}
                {b.releaseAt ? <>, or automatically on {dateTime.format(new Date(b.releaseAt))} if they don&apos;t answer</> : null}.
              </p>
            ) : delivered ? (
              <p>They asked for a change. Make it, then hand over again. The money stays held.</p>
            ) : (
              <p>Paid. The money is held by Rezlify. Do the work, then {handsOver ? "hand it over here" : "mark it done"}.</p>
            )
          ) : b.doneAt ? (
            <p>
              {delivered ? `${b.shop.name} handed over the work. Check it, then accept it` : `${b.shop.name} says the job is done. Confirm if you're happy`}
              {delivered && b.can.requestChanges ? " or ask for a change" : ""}
              {b.releaseAt ? <>. If you don&apos;t answer by {dateTime.format(new Date(b.releaseAt))}, they&apos;re paid automatically</> : null}.
            </p>
          ) : delivered ? (
            <p>You asked for a change. We&apos;ll tell you when {b.shop.name} hands over again. Your money stays held.</p>
          ) : (
            <p>Paid. We&apos;re holding your money until you {handsOver ? "accept the work" : "confirm the job is done"}.</p>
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

      {/* Provider: hand over online work (always open when that's how the work is delivered). */}
      {b.can.deliver && (handsOver || open === "handover") ? (
        <HandOverForm booking={b} onDone={(nb, msg) => { setOpen(null); onUpdated(nb, msg); }} onCancel={handsOver ? undefined : () => setOpen(null)} />
      ) : null}
      {open === "changes" ? <ChangeForm booking={b} onDone={(nb, msg) => { setOpen(null); onUpdated(nb, msg); }} onCancel={() => setOpen(null)} /> : null}

      {/* Report a problem / refund / confirm. */}
      {open === "dispute" ? (
        <DisputeForm busy={busy === "dispute"} error={error} onCancel={() => setOpen(null)} onSend={(body) => void run("dispute", body)} />
      ) : null}
      {open === "refund" || open === "confirm" ? (
        <div className="rounded-xl border border-line-strong p-3.5">
          <p className="font-semibold">
            {open === "refund"
              ? `Refund ${naira(b.invoice?.total ?? 0)} to ${b.customer.name}?`
              : delivered
                ? `Accept the work and pay ${b.shop.name}?`
                : `Pay ${b.shop.name} now?`}
          </p>
          <p className="mt-0.5 text-muted">
            {open === "refund"
              ? "Do this if you can't do the job. The customer gets the full price back and the booking closes."
              : delivered
                ? "Only accept once you've downloaded and checked everything. This can't be undone."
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
              {busy ? "Saving…" : open === "refund" ? "Refund the customer" : delivered ? "Yes, accept the work" : "Yes, the job is done"}
            </button>
            <button type="button" onClick={() => setOpen(null)} className="px-3 font-semibold text-muted hover:text-ink">
              Back
            </button>
          </div>
        </div>
      ) : null}

      {open === null && (b.can.done || b.can.confirm || b.can.dispute || b.can.refund || b.can.receipt || b.can.contract || b.can.deliver || b.can.requestChanges) ? (
        <div className="flex flex-wrap items-center gap-2">
          {b.can.done && !handsOver ? (
            <button type="button" disabled={busy === "done"} onClick={() => void run("done")} className={dark}>
              {busy === "done" ? "Saving…" : "The job is done"}
            </button>
          ) : null}
          {b.can.deliver && !handsOver ? (
            <button type="button" onClick={() => setOpen("handover")} className={outline}>
              Hand over files
            </button>
          ) : null}
          {b.can.confirm && (!delivered || b.doneAt) ? (
            <button type="button" onClick={() => setOpen("confirm")} className={dark}>
              {delivered ? "Accept the work" : "Confirm job done"}
            </button>
          ) : null}
          {b.can.requestChanges ? (
            <button type="button" onClick={() => setOpen("changes")} className={outline}>
              Ask for a change ({b.changes.allowed - b.changes.used} left)
            </button>
          ) : null}
          {b.can.dispute ? (
            <button type="button" onClick={() => setOpen("dispute")} className={outline}>
              Report a problem
            </button>
          ) : null}
          {b.can.contract ? (
            <Link href={`/bookings/${b.id}/contract`} className="px-2 font-semibold text-ink underline-offset-4 hover:underline">
              Agreement
            </Link>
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
            {inv.processorFee ? (
              <div className="flex justify-between gap-4 text-muted">
                <dt>Paystack charge</dt>
                <dd className="tabular-nums">−{naira(inv.processorFee)}</dd>
              </div>
            ) : null}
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
  onSend: (body: { items: { label: string; amount: number }[]; note?: string; terms?: TermsBody }) => void;
  onCancel: () => void;
}) {
  const [lines, setLines] = useState<Line[]>(
    b.invoice?.items.map((i) => ({ label: i.label, amount: String(i.amount) })) ?? [{ label: `${b.trade.name}`, amount: "" }],
  );
  const [note, setNote] = useState(b.invoice?.note ?? "");
  const [terms, setTerms] = useState<TermsDraft>(() => draftFrom(b.terms));
  const [withTerms, setWithTerms] = useState(b.termsRequired || b.terms !== null);
  const termsReady = !withTerms || termsComplete(terms, b.termsRequired);
  const total = lines.reduce((sum, l) => sum + (Number(l.amount.replace(/[^\d]/g, "")) || 0), 0);
  const ready = lines.every((l) => l.label.trim().length >= 2 && Number(l.amount.replace(/[^\d]/g, "")) > 0);

  function set(n: number, patch: Partial<Line>) {
    setLines((list) => list.map((l, i) => (i === n ? { ...l, ...patch } : l)));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || !termsReady) return;
        onSend({
          items: lines.map((l) => ({ label: l.label.trim(), amount: Number(l.amount.replace(/[^\d]/g, "")) })),
          note: note.trim() || undefined,
          terms: withTerms ? termsBody(terms) : undefined,
        });
      }}
      className="rounded-xl border border-line-strong p-3.5"
    >
      <p className="font-semibold">Your price</p>
      <p className="text-xs text-muted">
        {b.termsRequired ? "One line per thing you charge for, e.g. design, printing, a monthly fee." : "One line per thing you charge for, e.g. sewing, materials, transport."}
      </p>
      <div className="mt-3 space-y-2">
        {lines.map((l, n) => (
          <div key={n} className="flex items-center gap-2">
            <input
              value={l.label}
              maxLength={80}
              onChange={(e) => set(n, { label: e.target.value })}
              placeholder={b.termsRequired ? "e.g. Logo design" : "e.g. Sewing: 2 senators"}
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
        <textarea rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={b.termsRequired ? "e.g. I start the day you pay." : "e.g. Ready 5 days after you pay."} className={field} />
      </label>

      <div className="mt-3 flex items-center justify-between rounded-lg bg-sand px-3 py-2 font-extrabold">
        <span>Total</span>
        <span className="tabular-nums">{naira(total)}</span>
      </div>
      <p className="mt-1.5 text-xs text-muted">Rezlify&apos;s small fee and any payment charge come off what you receive. You&apos;ll see the exact amounts after sending.</p>

      {withTerms ? (
        <TermsFields terms={terms} setTerms={setTerms} required={b.termsRequired} onRemove={b.termsRequired ? undefined : () => setWithTerms(false)} />
      ) : (
        <button type="button" onClick={() => setWithTerms(true)} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
          + Add terms: what&apos;s included and when it&apos;s ready (optional)
        </button>
      )}

      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy || !ready || !termsReady} className={dark}>
          {busy ? "Sending…" : withTerms ? (b.invoice ? "Send new quote" : "Send quote") : b.invoice ? "Send new price" : "Send price"}
        </button>
        <button type="button" onClick={onCancel} className="px-3 font-semibold text-muted hover:text-ink">
          Back
        </button>
      </div>
    </form>
  );
}

/* ---------------------------------- terms ---------------------------------- */

type TermsDraft = { scope: string; deliverables: string[]; dueOn: string; revisions: string; excluded: string };
type TermsBody = { scope: string | null; deliverables: string[]; due_on: string | null; revisions: number | null; excluded: string | null };

const MAX_DELIVERABLES = 10;

function draftFrom(t: BookingTerms | null): TermsDraft {
  return {
    scope: t?.scope ?? "",
    deliverables: t?.deliverables.length ? [...t.deliverables] : [""],
    dueOn: t?.dueOn ?? "",
    revisions: t?.revisions === null || t?.revisions === undefined ? "" : String(t.revisions),
    excluded: t?.excluded ?? "",
  };
}

function termsComplete(t: TermsDraft, required: boolean): boolean {
  const deliverables = t.deliverables.filter((d) => d.trim().length >= 2);
  if (!required) return t.dueOn === "" || /^\d{4}-\d{2}-\d{2}$/.test(t.dueOn);
  return t.scope.trim().length >= 10 && deliverables.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.dueOn);
}

function termsBody(t: TermsDraft): TermsBody {
  return {
    scope: t.scope.trim() || null,
    deliverables: t.deliverables.map((d) => d.trim()).filter(Boolean),
    due_on: t.dueOn || null,
    revisions: t.revisions === "" ? null : Number(t.revisions),
    excluded: t.excluded.trim() || null,
  };
}

/** Today in Lagos, as "2026-11-22", for the date picker's earliest day. */
function todayInLagos(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

function TermsFields({
  terms: t,
  setTerms,
  required,
  onRemove,
}: {
  terms: TermsDraft;
  setTerms: (fn: (t: TermsDraft) => TermsDraft) => void;
  required: boolean;
  onRemove?: () => void;
}) {
  const set = (patch: Partial<TermsDraft>) => setTerms((x) => ({ ...x, ...patch }));
  const setDeliverable = (n: number, v: string) => setTerms((x) => ({ ...x, deliverables: x.deliverables.map((d, i) => (i === n ? v : d)) }));

  return (
    <div className="mt-4 rounded-xl bg-sand/60 p-3.5 ring-1 ring-line">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">Terms</p>
          <p className="text-xs text-muted">
            {required ? "Clients see these before paying. Once they pay, your quote and these terms are your agreement." : "Optional. Once they pay, these are your agreement."}
          </p>
        </div>
        {onRemove ? (
          <button type="button" onClick={onRemove} className="shrink-0 text-xs font-semibold text-muted hover:text-ink">
            Remove
          </button>
        ) : null}
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">What the work covers</span>
        <textarea
          rows={3}
          value={t.scope}
          maxLength={1500}
          onChange={(e) => set({ scope: e.target.value })}
          placeholder="e.g. A logo and one A5 flyer for Sweet Crumbs bakery, in warm colours. Two logo ideas to choose from."
          className={field}
        />
      </label>

      <div className="mt-3">
        <span className="mb-1.5 block text-sm font-semibold">What you&apos;ll hand over</span>
        <div className="space-y-2">
          {t.deliverables.map((d, n) => (
            <div key={n} className="flex items-center gap-2">
              <input
                value={d}
                maxLength={120}
                onChange={(e) => setDeliverable(n, e.target.value)}
                placeholder={n === 0 ? "e.g. Logo in PNG and SVG" : "e.g. A5 flyer, print-ready PDF"}
                aria-label={`Thing to hand over ${n + 1}`}
                className={cn(field, "min-w-0 flex-1")}
              />
              {t.deliverables.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setTerms((x) => ({ ...x, deliverables: x.deliverables.filter((_, i) => i !== n) }))}
                  aria-label="Remove"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg text-muted hover:bg-card hover:text-ink"
                >
                  ×
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {t.deliverables.length < MAX_DELIVERABLES ? (
          <button type="button" onClick={() => setTerms((x) => ({ ...x, deliverables: [...x.deliverables, ""] }))} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">
            + Add another
          </button>
        ) : null}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Ready by</span>
          <input type="date" value={t.dueOn} min={todayInLagos()} onChange={(e) => set({ dueOn: e.target.value })} className={cn(field, "h-11")} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Rounds of changes included</span>
          <select value={t.revisions} onChange={(e) => set({ revisions: e.target.value })} className={cn(field, "h-11")}>
            <option value="">Don&apos;t say</option>
            <option value="0">None</option>
            {[1, 2, 3, 4, 5].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
            <option value="10">Up to 10</option>
          </select>
        </label>
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">
          Not included <span className="font-normal text-muted">(optional)</span>
        </span>
        <textarea
          rows={2}
          value={t.excluded}
          maxLength={600}
          onChange={(e) => set({ excluded: e.target.value })}
          placeholder="e.g. Printing isn't included. You send your photos and menu before I start."
          className={field}
        />
      </label>
    </div>
  );
}

/** The terms on a quote, as both sides see them. */
function TermsView({ terms: t, viewer }: { terms: BookingTerms; viewer: Booking["viewer"] }) {
  return (
    <div className="rounded-xl border border-line">
      <div className="flex items-center justify-between gap-3 border-b border-line px-3.5 py-2">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">Terms</p>
        {t.acceptedAt ? (
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-brand-700">Agreed</span>
        ) : viewer === "artisan" ? (
          <span className="text-[11px] font-semibold text-muted">Agreed when they pay</span>
        ) : null}
      </div>
      <div className="space-y-3 px-3.5 py-3">
        {t.scope ? <p className="whitespace-pre-line text-ink-3">{t.scope}</p> : null}
        {t.deliverables.length ? (
          <div>
            <p className="text-xs text-muted">{viewer === "artisan" ? "You hand over" : "You get"}</p>
            <ul className="mt-1 space-y-1">
              {t.deliverables.map((d) => (
                <li key={d} className="flex gap-2">
                  <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                  {d}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <dl className="flex flex-wrap gap-x-6 gap-y-1.5">
          {t.dueOn ? (
            <div>
              <dt className="text-xs text-muted">Ready by</dt>
              <dd className="font-semibold">
                {dueLabel(t.dueOn)}
                {t.overdue ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">Overdue</span> : null}
              </dd>
            </div>
          ) : null}
          {t.revisions !== null ? (
            <div>
              <dt className="text-xs text-muted">Rounds of changes</dt>
              <dd className="font-semibold">{t.revisions === 0 ? "None" : t.revisions}</dd>
            </div>
          ) : null}
        </dl>
        {t.excluded ? (
          <p className="text-ink-3">
            <span className="block text-xs text-muted">Not included</span>
            {t.excluded}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------------------------- paying --------------------------------- */

function PaystackBox({ booking: b, popup, busy, onRefresh }: { booking: Booking; popup: PayPopup; busy: MoneyAction | null; onRefresh: () => void }) {
  const p = b.payment!;
  const [opening, setOpening] = useState(false);

  async function pay() {
    setOpening(true);
    await popup.pay(p.payUrl!, paidBack(b.id));
    setOpening(false);
  }

  return (
    <div className="space-y-2">
      <PayWaiting popup={popup} />
      {!popup.waiting ? (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={opening} onClick={() => void pay()} className={cn(dark, "w-full sm:w-auto")}>
              {opening ? "Opening payment…" : `Pay ${naira(p.amount)}`}
            </button>
            <button type="button" disabled={busy !== null} onClick={onRefresh} className={cn(outline, "w-full sm:w-auto")}>
              {busy === "pay" ? "Checking…" : "I've paid, check"}
            </button>
          </div>
          <p className="text-xs text-muted">Pay with card, bank transfer or USSD on Paystack. Your money is held by Rezlify and {b.shop.name} is only paid after you confirm the job is done.</p>
        </>
      ) : null}
    </div>
  );
}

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
