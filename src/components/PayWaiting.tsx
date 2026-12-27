"use client";

import type { CSSProperties } from "react";
import type { PayPopup } from "@/lib/pay-popup";

/** Shown after the payment popup is closed: carry on with the same payment, or say it's already paid. */
export function PayWaiting({ popup, style }: { popup: PayPopup; style?: CSSProperties }) {
  const w = popup.waiting;
  if (!w) return null;
  return (
    <div role="status" className="grid gap-2.5 rounded-[14px] border border-current/20 p-4 text-sm">
      <p className="m-0 font-bold">Your payment isn&apos;t finished.</p>
      <button type="button" onClick={() => void popup.pay(w.url, w.back)} className="h-12 rounded-full border-0 bg-ink px-4 text-sm font-extrabold text-card" style={style}>
        Continue payment
      </button>
      <button type="button" onClick={() => window.location.assign(w.back)} className="h-11 rounded-full border border-current/30 bg-transparent px-4 text-sm font-bold">
        I&apos;ve already paid
      </button>
      <a href={w.url} className="text-center text-[13px] underline opacity-70">Window not working? Pay on Paystack&apos;s page</a>
    </div>
  );
}
