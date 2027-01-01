"use client";

import { useState } from "react";
import { rez, RezError, type RezOffer } from "@/lib/rezai";
import { openPaystack } from "@/lib/site-publishing";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

type Checked = { paid: boolean; left: number };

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

/** "Pay for more builds", over whatever was on screen. What they had typed stays where it was. */
export function PayBox({ offer, onPaid, onClose }: { offer: RezOffer; onPaid: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(0);

  const pay = async () => {
    setBusy(true);
    setMessage("");
    try {
      const started = await rez<{ reference: string; url: string; access_code: string }>("/top-ups", "POST", {});
      const outcome = await openPaystack({ url: started.url, accessCode: started.access_code });
      if (outcome === "redirected") return;
      if (outcome === "closed") {
        setMessage("The payment window was closed. Nothing was charged.");
        return;
      }
      setMessage("Confirming your payment…");
      const result = await confirmPayment(started.reference);
      if (result.paid) {
        setDone(result.left);
        setMessage("");
        onPaid();
      } else {
        setMessage("We have not heard from Paystack yet. If you were charged, your builds arrive in a minute or two.");
      }
    } catch (e) {
      setMessage(e instanceof RezError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="veil pay" role="dialog" aria-modal="true" aria-label="More builds">
      <div className="dialog">
        <h2>{done ? "You are set" : "Your free builds are used up"}</h2>
        {done ? (
          <p role="status">
            You have {done} {done === 1 ? "build" : "builds"} for the next 24 hours. Close this and press send.
          </p>
        ) : (
          <>
            <p>Get more now, or come back tomorrow for free ones.</p>
            <div className="price">
              <b>{naira(offer.price)}</b>
              <span>
                for {offer.uses} {offer.uses === 1 ? "build or change" : "builds or changes"}, to use within 24 hours
              </span>
            </div>
          </>
        )}
        {message && <p role="status">{message}</p>}
        <div className="actions">
          <button type="button" disabled={busy} onClick={onClose}>
            {done ? "Close" : "Not now"}
          </button>
          {!done && (
            <button type="button" className="primary" disabled={busy} onClick={() => void pay()}>
              {busy ? "Please wait…" : `Pay ${naira(offer.price)}`}
            </button>
          )}
        </div>
        {!done && <small>Paid on Paystack: card, bank transfer or USSD.</small>}
      </div>
    </div>
  );
}
