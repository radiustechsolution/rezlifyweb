"use client";

import { useCallback, useState } from "react";
import { openPaystack } from "@/lib/site-publishing";

/** The popup's code is the last part of the address Paystack gave us. */
function accessCodeFrom(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname === "checkout.paystack.com" ? (u.pathname.split("/").filter(Boolean).pop() ?? "") : "";
  } catch {
    return "";
  }
}

export type PayPopup = {
  /** Opens the payment on top of the page. When it's paid, goes to `back`, which confirms it. */
  pay: (url: string, back: string) => Promise<"paid" | "closed" | "redirected">;
  /** Set when the buyer closed the popup without finishing. */
  waiting: { url: string; back: string } | null;
  clear: () => void;
};

export function usePayPopup(): PayPopup {
  const [waiting, setWaiting] = useState<PayPopup["waiting"]>(null);

  const pay = useCallback(async (url: string, back: string) => {
    const accessCode = accessCodeFrom(url);
    if (!accessCode) {
      window.location.assign(url);
      return "redirected";
    }
    const outcome = await openPaystack({ url, accessCode });
    if (outcome === "paid") window.location.assign(back);
    else if (outcome === "closed") setWaiting({ url, back });
    return outcome;
  }, []);

  const clear = useCallback(() => setWaiting(null), []);

  return { pay, waiting, clear };
}
