"use client";

import { useEffect, useState } from "react";
import { call, json } from "@/lib/site-builder";
import { cn } from "@/lib/utils";

type Payer = "business" | "customer";

const options: { key: Payer; title: string; text: string }[] = [
  { key: "customer", title: "The customer pays it", text: "A small card fee is added at checkout, and you receive the full price of what they ordered." },
  { key: "business", title: "I pay it", text: "Customers pay exactly your prices. Paystack's charge is taken from your payout, usually about 1.5%." },
];

/** Who pays Paystack's card charge on online orders. Applies to orders placed from now on. */
export function CardFeeSettings() {
  const [payer, setPayer] = useState<Payer | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    call<{ data: { payer: Payer } }>("/api/me/site/card-fee")
      .then((r) => alive && setPayer(r.data.payer))
      .catch(() => alive && setProblem("We couldn't load this setting."));
    return () => {
      alive = false;
    };
  }, []);

  async function choose(next: Payer) {
    if (busy || next === payer) return;
    const before = payer;
    setPayer(next);
    setBusy(true);
    setProblem("");
    try {
      await call("/api/me/site/card-fee", json("PUT", { payer: next }));
    } catch {
      setPayer(before);
      setProblem("We couldn't save that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!payer) return problem ? <p role="alert" className="mt-4 text-sm text-red-600">{problem}</p> : null;

  return (
    <section className="mt-5 rounded-[16px] border border-line bg-card p-4">
      <h2 className="m-0 text-[16px] font-extrabold">Card payment fee</h2>
      <p className="mt-0.5 text-[13px] text-muted">When a customer pays online, Paystack takes a small charge. Who should cover it?</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Who pays the card fee">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={payer === o.key}
            disabled={busy}
            onClick={() => void choose(o.key)}
            className={cn("cursor-pointer rounded-[12px] border p-3 text-left disabled:opacity-60", payer === o.key ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}
          >
            <span className="block text-[14px] font-bold text-ink">{o.title}</span>
            <span className="mt-0.5 block text-[13px] text-muted">{o.text}</span>
          </button>
        ))}
      </div>
      {problem && <p role="alert" className="mt-2 text-sm text-red-600">{problem}</p>}
    </section>
  );
}
