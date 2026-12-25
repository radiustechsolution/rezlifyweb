"use client";

import { useState, type FormEvent } from "react";
import { naira, type EventView, type MyTicket } from "@/lib/events";
import type { Paint } from "./EventDesigns";

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

/** What a buyer is told about money back before they pay. */
export function RefundTerms({ event, p }: { event: EventView; p: Paint }) {
  const [now] = useState(() => Date.now());
  const window_ = event.refunds?.days;
  const isEvent = event.kind === "event";
  const late = Boolean(window_ && isEvent && event.startsAt && new Date(event.startsAt).getTime() - window_ * 86_400_000 <= now);
  const text = !window_
    ? `${isEvent ? "Tickets are" : "This payment is"} not refundable unless the organiser decides otherwise.`
    : late
      ? "The time to ask for a refund has passed for this event."
      : `You can ask for a refund until ${days(window_)} ${isEvent ? "before the event" : "after paying"}. If the organiser agrees, you get your money back, less Paystack's charge (about 1.5%, plus ₦100 from ₦2,500).`;
  return <p className="m-0 text-[13px]" style={{ color: p.soft }}>{text}</p>;
}

/** On the ticket or receipt: ask for money back, or see what happened to the request. */
export function RefundBlock({ event, ticket, p }: { event: EventView; ticket: MyTicket; p: Paint }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const refund = ticket.refund;
  if (!refund) return null;

  const box = "m-0 rounded-[14px] border p-4 text-center text-sm font-semibold";
  const sum = naira(refund.amountNaira);
  if (refund.state === "refunded") return <p className={box} style={{ borderColor: p.line }}>{sum} is going back the way you paid. It usually arrives in 3 to 10 working days.</p>;
  if (refund.state === "declined") return <p className={box} style={{ borderColor: p.line }}>The organiser did not agree to a refund. Your {event.kind === "event" ? "ticket is still valid" : "payment stands"}.</p>;
  if (sent || refund.state === "asked") return <p role="status" className={box} style={{ borderColor: p.line }}>Your refund request is with the organiser. We&apos;ll email you their answer.</p>;

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/events/${event.slug}/tickets/${ticket.code}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, reason }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error((Object.values(body?.errors ?? {})[0] as string[] | undefined)?.[0] ?? body?.message ?? "That did not send. Please try again.");
      setSent(true);
    } catch (err) {
      setError(err instanceof TypeError ? "No internet connection. Please try again." : err instanceof Error ? err.message : "That did not send.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-sm font-bold underline">Ask for a refund</button>;

  const field = "w-full rounded-[14px] border bg-transparent px-4 py-3 text-[16px]";
  const style = { borderColor: p.line, color: p.ink };
  const until = refund.until ? new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(refund.until)) : "";
  return (
    <form onSubmit={send} className="grid gap-3 rounded-[14px] border p-4" style={{ borderColor: p.line }}>
      <p className="m-0 text-sm font-bold">Ask for a refund</p>
      <p className="m-0 text-[13px]" style={{ color: p.soft }}>The organiser decides. If they agree, you get {sum} back, which is what you paid less Paystack&apos;s charge.{ticket.group ? " It covers everyone on this booking." : ""}{until ? ` Ask before ${until}.` : ""}</p>
      <label className="grid gap-1.5 text-sm font-bold">The email you paid with<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} style={style} /></label>
      <label className="grid gap-1.5 text-sm font-bold">Why do you want a refund?<textarea required minLength={3} maxLength={300} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={field} style={style} /></label>
      {error && <p role="alert" className="m-0 text-sm font-bold" style={{ color: p.dark ? "#ffb4ab" : "#b3261e" }}>{error}</p>}
      <button type="submit" disabled={busy} className="h-12 rounded-full text-[15px] font-extrabold disabled:opacity-50" style={{ background: p.ink, color: p.page }}>{busy ? "Sending…" : "Send request"}</button>
      <button type="button" onClick={() => setOpen(false)} className="text-sm font-bold underline">Cancel</button>
    </form>
  );
}
