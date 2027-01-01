"use client";

import { useState } from "react";
import { creditCount, creditsNow, rez, RezError, type RezList } from "@/lib/rezai";
import { openPaystack } from "@/lib/site-publishing";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Lagos" });

type Checked = { paid: boolean; left: number };
type Item = { id: string; price: number; name: string; line: string };

/** Paystack's word usually arrives within seconds: ask a few times. */
export async function confirmPayment(reference: string) {
  const check = () => rez<Checked>(`/top-ups/${reference}/check`, "POST", {});
  let last = await check();
  for (let i = 0; i < 6 && !last.paid; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    last = await check();
  }
  return last;
}

/** "Add credits", over whatever was on screen. What they had typed stays where it was. */
export function PayBox({ list, onChanged, onClose }: { list: RezList; onChanged: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const plan = list.plan;

  const items: Item[] = [
    ...(list.offer?.plan && !plan?.renews
      ? [{ id: "plan", price: list.offer.plan.price, name: `${creditCount(list.offer.plan.credits)} every month`, line: "Unused ones carry over for one month" }]
      : []),
    ...(list.offer?.packs ?? []).map((p) => ({ id: p.id, price: p.price, name: creditCount(p.credits), line: "One payment. Lasts 12 months" })),
  ];
  const [picked, setPicked] = useState(items[0]?.id ?? "");
  const chosen = items.find((i) => i.id === picked) ?? items[0];

  const pay = async () => {
    if (!chosen) return;
    setBusy(true);
    setMessage("");
    try {
      const started = await rez<{ reference: string; url: string; access_code: string }>("/top-ups", "POST", { item: chosen.id });
      const outcome = await openPaystack({ url: started.url, accessCode: started.access_code });
      if (outcome === "redirected") return;
      if (outcome === "closed") {
        setMessage("The payment window was closed. Nothing was charged.");
        return;
      }
      setMessage("Confirming your payment…");
      const result = await confirmPayment(started.reference);
      if (result.paid) {
        setDone(true);
        setMessage("");
        onChanged();
      } else {
        setMessage("We have not heard from Paystack yet. If you were charged, your credits arrive in a minute or two.");
      }
    } catch (e) {
      setMessage(e instanceof RezError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!plan || !window.confirm(`Cancel your monthly plan? Your card will not be charged again. Credits you have paid for stay.`)) return;
    setBusy(true);
    setMessage("");
    try {
      await rez("/plan/cancel", "POST", {});
      setMessage("Your plan is cancelled. You will not be charged again.");
      onChanged();
    } catch (e) {
      setMessage(e instanceof RezError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="veil pay" role="dialog" aria-modal="true" aria-label="Add credits">
      <div className="dialog">
        <h2>{done ? "Your credits are in" : "Add credits"}</h2>
        <p role={done ? "status" : undefined}>
          You have {creditCount(creditsNow(list))}.
          {list.costs && !done ? ` A new website uses ${list.costs.new}, a change uses ${list.costs.change}.` : ""}
          {done ? " Close this and carry on." : ""}
        </p>
        {!done && plan && (
          <div className="onplan">
            <span>
              <b>Monthly plan: {creditCount(plan.credits)}</b>
              {plan.renews ? `Renews on ${day(plan.until)} for ${naira(plan.price)}.` : `Ends on ${day(plan.until)}. It does not renew by itself.`}
            </span>
            {plan.renews && (
              <button type="button" disabled={busy} onClick={() => void cancel()}>
                Cancel plan
              </button>
            )}
          </div>
        )}
        {!done && (
          <div className="packs" role="radiogroup" aria-label="What to buy">
            {items.map((i) => (
              <button key={i.id} type="button" role="radio" aria-checked={i.id === chosen?.id} onClick={() => setPicked(i.id)}>
                <span>
                  <b>{i.name}</b>
                  <small>{i.line}</small>
                </span>
                <em>{naira(i.price)}</em>
              </button>
            ))}
          </div>
        )}
        {message && <p role="status">{message}</p>}
        <div className="actions">
          <button type="button" disabled={busy} onClick={onClose}>
            {done ? "Close" : "Not now"}
          </button>
          {!done && chosen && (
            <button type="button" className="primary" disabled={busy} onClick={() => void pay()}>
              {busy ? "Please wait…" : `Pay ${naira(chosen.price)}`}
            </button>
          )}
        </div>
        {!done && chosen && (
          <small>
            {chosen.id === "plan"
              ? `Pay by card and ${naira(chosen.price)} is charged every month until you cancel here. By transfer or USSD, you pay again yourself.`
              : "Paid on Paystack: card, bank transfer or USSD."}
          </small>
        )}
      </div>
    </div>
  );
}
