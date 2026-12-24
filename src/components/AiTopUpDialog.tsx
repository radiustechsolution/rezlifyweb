"use client";

import { useEffect, useState } from "react";
import { startTopUp, TOP_UP_EVENT, waitForTopUp, type TopUpOffer } from "@/lib/ai-top-up";
import { openPaystack } from "@/lib/site-publishing";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** "Pay for more tries", over whatever screen asked. What the person had typed stays where it was. */
export function AiTopUpDialog() {
  const [offer, setOffer] = useState<TopUpOffer | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    const open = (e: Event) => {
      setOffer((e as CustomEvent<TopUpOffer>).detail);
      setMessage("");
      setDone("");
    };
    window.addEventListener(TOP_UP_EVENT, open);

    // Back from Paystack's own page, used when the pay window could not open here.
    const reference = new URLSearchParams(window.location.search).get("aitopup");
    if (reference && /^AI-[A-Z0-9]{12}$/.test(reference)) {
      void waitForTopUp(reference)
        .then((r) => {
          if (r.paid) setDone(`Payment received. You have ${r.left} extra tries for the next 24 hours.`);
        })
        .catch(() => {});
    }

    return () => window.removeEventListener(TOP_UP_EVENT, open);
  }, []);

  function close() {
    if (busy) return;
    setOffer(null);
    setDone("");
  }

  async function pay() {
    if (!offer) return;
    setBusy(true);
    setMessage("");
    try {
      const started = await startTopUp(offer.feature);
      const outcome = await openPaystack({ reference: started.reference, url: started.url, accessCode: started.access_code, amount: started.price, email: "" });
      if (outcome === "redirected") return;
      if (outcome === "closed") {
        setMessage("The payment window was closed. Nothing was charged.");
        return;
      }
      setMessage("Confirming your payment…");
      const result = await waitForTopUp(started.reference);
      if (result.paid) setDone(`Done. You have ${result.left} extra tries. Close this and press the button again.`);
      else setMessage("We haven't heard from Paystack yet. If you were charged, your tries arrive in a minute or two.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!offer && !done) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="ai-top-up-title" className="w-full max-w-sm rounded-[22px] border border-line bg-card p-6 text-ink shadow-lift">
        <h2 id="ai-top-up-title" className="m-0 text-[21px] font-extrabold tracking-[-0.02em]">
          {done ? "You're set" : "Today's free tries are used"}
        </h2>
        {done ? (
          <p role="status" className="m-0 mt-2 text-[14px]">
            {done}
          </p>
        ) : offer ? (
          <>
            <p className="m-0 mt-2 text-[14px] text-muted">Get more now, or come back tomorrow.</p>
            <div className="mt-4 rounded-[14px] bg-brand-500/10 px-4 py-3">
              <p className="m-0 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{naira(offer.price)}</p>
              <p className="m-0 text-[13px] text-muted">
                for {offer.uses} more {offer.uses === 1 ? "try" : "tries"}, to use within 24 hours.
              </p>
            </div>
          </>
        ) : null}

        {message && !done ? (
          <p role="status" className="m-0 mt-4 rounded-[10px] bg-sand px-3 py-2 text-[13px] font-semibold">
            {message}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2">
          {offer && !done ? (
            <button type="button" disabled={busy} onClick={() => void pay()} className="inline-flex h-11 items-center justify-center rounded-[12px] bg-ink px-5 text-sm font-bold text-card hover:opacity-90 disabled:opacity-50">
              {busy ? "Please wait…" : `Pay ${naira(offer.price)}`}
            </button>
          ) : null}
          <button type="button" disabled={busy} onClick={close} className="inline-flex h-11 items-center justify-center rounded-[12px] border border-line-strong px-5 text-sm font-semibold hover:bg-sand disabled:opacity-50">
            {done ? "Close" : "Not now"}
          </button>
        </div>
        {offer && !done ? <p className="m-0 mt-3 text-center text-[12px] text-muted">Paid on Paystack. Card, bank transfer or USSD.</p> : null}
      </div>
    </div>
  );
}
