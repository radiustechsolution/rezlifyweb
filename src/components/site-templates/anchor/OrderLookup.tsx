"use client";

import { useEffect, useState } from "react";
import { lookUpOrder, readLastOrder, type LookedUpOrder } from "@/lib/site-store";
import { money } from "./helpers";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const box = "min-h-12 w-full rounded-[14px] border-[1.5px] bg-transparent px-4 text-base focus:outline-none";

const PAYMENT: Record<string, string> = {
  paid: "Paid. Thank you.",
  pending: "Waiting for your payment. If you have just paid, it can take a minute to show.",
  expired: "This order was not paid in time, so it was cancelled.",
  refund_due: "Your payment is being refunded.",
  refunded: "Your payment has been refunded. Your bank can take a few days to show it.",
  unpaid: "Not paid yet. You pay the business directly.",
};

const STEPS: { key: LookedUpOrder["status"]; label: string; hint: string }[] = [
  { key: "new", label: "Received", hint: "We have your order and will contact you." },
  { key: "confirmed", label: "Confirmed", hint: "It is confirmed and being prepared." },
  { key: "completed", label: "Done", hint: "You have received it. Thank you!" },
];

/** A customer checks on an order with the code they were given and the phone number they used. */
export function OrderLookup({ site, enabled }: { site: string; enabled: boolean }) {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<LookedUpOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function find(forCode: string, forPhone: string) {
    if (!forCode.trim() || !forPhone.trim()) return setError("Enter your order code and the phone number you used.");
    setError("");
    setBusy(true);
    try {
      setOrder(await lookUpOrder(site, forCode, forPhone));
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "We couldn't find that order.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void find(code, phone);
  }

  // Coming back from paying: the order just placed on this device is shown straight away.
  useEffect(() => {
    if (!enabled) return;
    // Reading the browser's storage waits until after the first paint, so the page matches what the server drew.
    const timer = window.setTimeout(() => {
      const last = readLastOrder(site);
      const fromLink = new URLSearchParams(window.location.search).get("code")?.toUpperCase();
      if (last && (!fromLink || fromLink === last.code)) {
        setCode(last.code);
        setPhone(last.phone);
        void find(last.code, last.phone);
      } else if (fromLink) {
        setCode(fromLink);
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site, enabled]);

  const index = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <section className="mx-auto max-w-[560px] pt-8 md:pt-16">
      <h1 className="an-big m-0 text-[clamp(52px,10vw,110px)] leading-[.9]">Your <span style={{ color: "var(--an-act)" }}>order</span></h1>
      <p className="mb-6 mt-3 text-base leading-[1.6]" style={muted}>Enter the code we gave you and the phone number you ordered with.</p>

      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Order code</span><input className={`${box} uppercase tracking-widest`} style={{ ...lineBorder, color: "var(--an-tx)" }} value={code} maxLength={8} autoCapitalize="characters" autoComplete="off" onChange={(e) => setCode(e.target.value)} /></label>
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Phone number</span><input className={box} style={{ ...lineBorder, color: "var(--an-tx)" }} type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} /></label>
        {error && <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--an-act)" }}>{error}</p>}
        <button type="submit" disabled={busy || !enabled} className="an-btn flex min-h-14 cursor-pointer items-center justify-center rounded-full text-base font-bold disabled:opacity-60" style={accentBg}>
          {enabled ? (busy ? "Looking…" : "Check my order") : "Works on your live website"}
        </button>
      </form>

      {order && (
        <div className="mt-8 flex flex-col gap-5">
          <div className="rounded-[20px] border p-5" style={{ background: "var(--an-card)", ...lineBorder }}>
            <div className="text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>ORDER {order.code}</div>
            {order.status === "cancelled" ? (
              <p className="mb-0 mt-2 text-lg font-bold">This order was cancelled.</p>
            ) : (
              <ol className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
                {STEPS.map((s, i) => (
                  <li key={s.key} className="flex items-start gap-3" style={{ opacity: i <= index ? 1 : 0.45 }}>
                    <span className="mt-0.5 flex size-6 flex-none items-center justify-center rounded-full text-xs font-extrabold" style={i <= index ? accentBg : { border: "1.5px solid var(--an-line)" }}>{i <= index ? "✓" : i + 1}</span>
                    <span>
                      <strong className="block">{s.label}</strong>
                      {i === index && <span className="text-sm" style={muted}>{s.hint}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mb-0 mt-4 text-[13px]" style={muted}>{PAYMENT[order.paymentStatus] ?? PAYMENT.unpaid} {order.deliveryMethod === "delivery" ? "For delivery." : "For pickup."}</p>
            {order.paymentStatus === "pending" && (
              <button type="button" disabled={busy} onClick={() => void find(code, phone)} className="mt-3 cursor-pointer text-sm font-bold underline">Check again</button>
            )}
          </div>

          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[15px]">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3"><span>{item.name}{item.variant ? ` · ${item.variant}` : ""} × {item.quantityLabel}</span><span>{money(item.lineTotal)}</span></li>
            ))}
          </ul>
          <div className="flex justify-between text-lg"><span style={muted}>Total</span><strong>{money(order.subtotal)}</strong></div>
        </div>
      )}
    </section>
  );
}
