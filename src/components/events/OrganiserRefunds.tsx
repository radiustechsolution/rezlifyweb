"use client";

import { useEffect, useState } from "react";
import { answerRefund, fetchRefunds, naira, refundAll, type OwnerEvent, type Person, type RefundRequest } from "@/lib/events";
import { btn, card, primary, problem } from "./ui";
import { useActingAs } from "@/lib/team";

type Done = (message: string) => void;
type Failed = (message: string) => void;

/** Requests waiting for the organiser, and the way to refund everyone for a cancelled event. */
export function OrganiserRefunds({ event, tick, onDone, onError }: { event: OwnerEvent; tick: number; onDone: Done; onError: Failed }) {
  const [requests, setRequests] = useState<RefundRequest[]>([]);
  const [held, setHeld] = useState(0);
  const [busy, setBusy] = useState(false);
  // Sending money back is the owner's alone.
  const team = useActingAs();

  useEffect(() => {
    let live = true;
    fetchRefunds(event.id)
      .then((r) => {
        if (!live) return;
        setRequests(r.data);
        setHeld(r.held);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [event.id, tick]);

  async function act(work: () => Promise<{ message: string }>) {
    setBusy(true);
    onError("");
    try {
      onDone((await work()).message);
    } catch (e) {
      onError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  const waiting = requests.filter((r) => r.state === "waiting");

  return (
    <>
      {waiting.length > 0 && (
        <section className={`${card} grid gap-3`}>
          <h2 className="m-0 text-[15px] font-extrabold">{waiting.length === 1 ? "1 refund request" : `${waiting.length} refund requests`}</h2>
          {waiting.map((r) => (
            <div key={r.id} className="grid gap-2 border-t border-line pt-3">
              <p className="m-0 font-bold">{r.name}</p>
              <p className="m-0 text-[13px] text-muted">{[r.phone, r.email, r.ticket, r.quantity > 1 ? `${r.quantity} people` : null, `paid ${naira(r.paidNaira)}`].filter(Boolean).join(" · ")}</p>
              <p className="m-0 text-sm">{r.reason}</p>
              {!team && <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} className={primary} onClick={() => { if (window.confirm(`Send ${naira(r.refundNaira)} back to ${r.name}? ${event.kind === "event" ? "Their ticket stops working." : ""}`)) void act(() => answerRefund(event.id, r.id, true)); }}>Refund {naira(r.refundNaira)}</button>
                <button type="button" disabled={busy} className={btn} onClick={() => { if (window.confirm(`Decline ${r.name}'s request?`)) void act(() => answerRefund(event.id, r.id, false)); }}>Decline</button>
              </div>}
            </div>
          ))}
          <p className="m-0 text-[13px] text-muted">{team ? "Only the owner can refund or decline these." : "Each person\u2019s money stays with us until you answer. Paystack\u2019s charge is not returned to the buyer."}</p>
        </section>
      )}
      {held > 0 && !team && (
        <details className="text-[13px]">
          <summary className="cursor-pointer font-bold">{event.kind === "event" ? "Cancelled the event?" : "Need to refund everyone?"}</summary>
          <p className="m-0 my-2 text-muted">This closes registration and sends back every payment we still hold ({held}). Each buyer gets what they paid less Paystack&apos;s charge. It can&apos;t be undone.</p>
          <button type="button" disabled={busy} className={`${btn} text-red-600`} onClick={() => { if (window.confirm(`Refund ${held} ${held === 1 ? "payment" : "payments"} and close registration? This can't be undone.`)) void act(() => refundAll(event.id)); }}>Refund everyone</button>
        </details>
      )}
    </>
  );
}

/** Under one person in the list: what they paid, and a refund while we still hold the money. */
export function PersonPayment({ event, person, onDone, onError }: { event: OwnerEvent; person: Person; onDone: Done; onError: Failed }) {
  const [busy, setBusy] = useState(false);
  const team = useActingAs();
  const pay = person.payment;
  if (!pay) return null;

  const words = { paid: `Paid ${naira(pay.paidNaira)}`, waiting: `Paid ${naira(pay.paidNaira)} · asked for a refund`, declined: `Paid ${naira(pay.paidNaira)} · refund declined`, refunded: `Refunded ${naira(pay.refundNaira)}` }[pay.state];

  async function refund() {
    if (!pay || !window.confirm(`Send ${naira(pay.refundNaira)} back to ${person.name ?? "this person"}? That is what they paid less Paystack's charge.${event.kind === "event" ? " Their ticket stops working." : ""}`)) return;
    setBusy(true);
    onError("");
    try {
      onDone((await answerRefund(event.id, pay.id, true)).message);
    } catch (e) {
      onError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <p className="m-0 mt-1.5 flex flex-wrap items-center gap-x-3 text-[13px] font-semibold">
      <span>{words}</span>
      {!team && pay.refundable && pay.state !== "refunded" && !person.checkedInAt && <button type="button" disabled={busy} className="underline disabled:opacity-50" onClick={() => void refund()}>Refund</button>}
    </p>
  );
}
