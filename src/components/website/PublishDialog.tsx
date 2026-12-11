"use client";

import { useEffect, useRef, useState } from "react";
import { fetchPublishing, naira, openPaystack, startPublishPayment, waitForPayment, type Publishing } from "@/lib/site-publishing";

/**
 * Shown when a website needs paying for before it goes live: the address, the price, what it covers, and one button
 * that opens Paystack's payment window over the builder. Once it is paid the website goes live from here.
 */
export function PublishDialog({ siteId, address, title, onClose, onPaid }: { siteId: string; address: string | null; title: string; onClose: () => void; onPaid: () => void }) {
  const [info, setInfo] = useState<Publishing | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    fetchPublishing()
      .then(setInfo)
      .catch(() => setMessage("We couldn't load the price. Please try again."));
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function pay() {
    setBusy(true);
    setMessage("");
    try {
      const started = await startPublishPayment([siteId]);
      const outcome = await openPaystack(started);
      if (outcome === "redirected") return;
      if (outcome === "closed") {
        setMessage("The payment window was closed. Nothing was charged.");
        return;
      }
      setMessage("Confirming your payment…");
      const result = await waitForPayment(started.reference);
      if (result.status === "paid") onPaid();
      else if (result.status === "failed") setMessage("The payment didn't go through. You were not charged. Please try again.");
      else setMessage("We haven't heard from Paystack yet. If you were charged, your website goes live in a minute or two. You can also check under Your websites.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const price = info?.price ?? 9800;
  const months = info?.months ?? 6;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="publish-title" className="w-full max-w-md rounded-[22px] border border-line bg-card p-6 text-ink shadow-lift">
        <p className="m-0 text-[13px] font-semibold text-muted">{title}</p>
        <h2 id="publish-title" className="m-0 mt-1 text-[22px] font-extrabold tracking-[-0.02em]">Put your website live</h2>
        <p className="m-0 mt-1 break-all text-sm font-semibold text-brand-500">{address ? `${address}.rezlify.com` : "Add an address first"}</p>

        <div className="mt-4 rounded-[14px] bg-brand-500/10 px-4 py-3">
          <p className="m-0 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{naira(price)}</p>
          <p className="m-0 text-[13px] text-muted">for {months} months online. Pay again when they end.</p>
        </div>

        <ul className="m-0 mt-4 list-none space-y-1.5 p-0 text-[14px]">
          {["Your address on rezlify.com, with HTTPS", "All your pages, products, orders and enquiries", "Change and republish as often as you like", "Your reminders by email before it ends"].map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden="true" className="text-brand-500">✓</span>
              {t}
            </li>
          ))}
        </ul>

        {message ? (
          <p role="status" className="mt-4 rounded-[10px] bg-sand px-3 py-2 text-[13px] font-semibold">
            {message}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2">
          <button type="button" disabled={busy || !address || !info} onClick={() => void pay()} className="inline-flex h-11 items-center justify-center rounded-[12px] bg-ink px-5 text-sm font-bold text-card hover:opacity-90 disabled:opacity-50">
            {busy ? "Please wait…" : `Pay ${naira(price)} and go live`}
          </button>
          <button ref={closeRef} type="button" disabled={busy} onClick={onClose} className="inline-flex h-11 items-center justify-center rounded-[12px] border border-line-strong px-5 text-sm font-semibold hover:bg-sand disabled:opacity-50">
            Not yet. Use Share to show someone a preview
          </button>
        </div>
        <p className="m-0 mt-3 text-center text-[12px] text-muted">Paid on Paystack. Card, bank transfer or USSD.</p>
      </div>
    </div>
  );
}
