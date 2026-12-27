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
  pay: (url: string, back: string) => Promise<void>;
  /** Set when the buyer closed the popup without finishing. */
  waiting: { url: string; back: string } | null;
  clear: () => void;
};

export function usePayPopup(): PayPopup {
  const [waiting, setWaiting] = useState<PayPopup["waiting"]>(null);

  const pay = useCallback(async (url: string, back: string) => {
    const accessCode = accessCodeFrom(url);
    if (!accessCode) return window.location.assign(url);
    const outcome = await openPaystack({ url, accessCode });
    if (outcome === "paid") window.location.assign(back);
    else if (outcome === "closed") setWaiting({ url, back });
  }, []);

  const clear = useCallback(() => setWaiting(null), []);

  return { pay, waiting, clear };
}
