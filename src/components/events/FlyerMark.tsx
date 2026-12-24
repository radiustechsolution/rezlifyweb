"use client";

import { useEffect, useState } from "react";
import { buyFlyerMark, checkFlyerMark, type OwnerEvent } from "@/lib/events";
import { openPaystack } from "@/lib/site-publishing";
import { card, primary, problem } from "./ui";

const REMOVED = "Done. Pictures now come out without “Made with Rezlify”.";

/** The organiser pays once to take "Made with Rezlify" off every attending picture for this event. */
export function FlyerMark({ event, onChanged }: { event: OwnerEvent; onChanged: (message: string) => Promise<void> }) {
  const clean = Boolean(event.flyer?.clean);
  const price = event.flyerMarkPrice ?? 0;
  const on = event.flyerOn || event.kind === "flyer";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const thing = event.kind;

  // A payment finished elsewhere (Paystack's own page, or a closed tab) is picked up when this screen opens.
  useEffect(() => {
    if (clean || price <= 0 || !on) return;
    let live = true;
    void checkFlyerMark(event.id)
      .then((paid) => {
        if (live && paid) return onChanged(REMOVED);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [event.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pay() {
    setBusy(true);
    setMessage("");
    try {
      const started = await buyFlyerMark(event.id);
      if (started.clean) return await onChanged(REMOVED);
      const outcome = await openPaystack({ reference: started.reference, url: started.url, accessCode: started.accessCode, amount: started.price, email: "" });
      if (outcome === "redirected") return;
      setMessage("Checking your payment…");
      // Paystack's word usually arrives within seconds. After a closed window, one look is enough.
      for (let i = 0; i < (outcome === "paid" ? 7 : 1); i++) {
        if (i) await new Promise((r) => setTimeout(r, 2000));
        if (await checkFlyerMark(event.id)) return await onChanged(REMOVED);
      }
      setMessage(outcome === "paid" ? "We haven't heard from Paystack yet. If you were charged, open this screen again in a minute." : "The payment window was closed.");
    } catch (e) {
      setMessage(problem(e));
    } finally {
      setBusy(false);
    }
  }

  if (!on || (!clean && price <= 0)) return null;

  return (
    <section className={`${card} grid gap-3`}>
      <h2 className="m-0 text-[15px] font-extrabold">{clean ? "“Made with Rezlify” is removed" : "Remove “Made with Rezlify”"}</h2>
      <p className="m-0 text-[13px] text-muted">
        {clean
          ? `Every picture made for this ${thing} comes out without it.`
          : `Pay ₦${price.toLocaleString("en-NG")} once and every picture made for this ${thing} comes out without it.`}
      </p>
      {!clean && (
        <>
          <button type="button" className={`${primary} justify-self-start`} disabled={busy} onClick={() => void pay()}>
            {busy ? "Please wait…" : `Pay ₦${price.toLocaleString("en-NG")}`}
          </button>
          <span className="text-[12px] text-muted">Paid on Paystack. Card, bank transfer or USSD.</span>
        </>
      )}
      {message && !clean && (
        <p role="status" className="m-0 text-[13px] font-semibold">
          {message}
        </p>
      )}
    </section>
  );
}
