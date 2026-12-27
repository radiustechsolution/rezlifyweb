"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { call, json } from "@/lib/site-builder";
import { useActingAs } from "@/lib/team";
import { cn } from "@/lib/utils";

type Payer = "business" | "customer";

const options: { key: Payer; title: string; text: string }[] = [
  { key: "customer", title: "The customer pays it", text: "A small card fee is added at checkout, and you receive the full price of what they ordered." },
  { key: "business", title: "I pay it", text: "Customers pay exactly your prices. Paystack's charge is taken from your payout, usually about 1.5%." },
];

type State = { payer: Payer; online: boolean; hasAccount: boolean; live: boolean };

/** Whether customers can pay online, and who pays Paystack's card charge. Applies to orders placed from now on. */
export function CardFeeSettings() {
  // Money settings are the owner's alone.
  const team = useActingAs();
  const [state, setState] = useState<State | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    call<{ data: State }>("/api/me/site/card-fee")
      .then((r) => alive && setState(r.data))
      .catch(() => alive && setProblem("We couldn't load this setting."));
    return () => {
      alive = false;
    };
  }, []);

  async function save(patch: { payer?: Payer; online?: boolean }) {
    if (busy || !state) return;
    setBusy(true);
    setProblem("");
    try {
      const r = await call<{ data: State }>("/api/me/site/card-fee", json("PUT", patch));
      setState(r.data);
    } catch {
      setProblem("We couldn't save that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (team) return null;
  if (!state) return problem ? <p role="alert" className="mt-4 text-sm text-red-600">{problem}</p> : null;

  return (
    <section className="mt-5 rounded-[16px] border border-line bg-card p-4">
      <h2 className="m-0 text-[16px] font-extrabold">Online payment</h2>
      {!state.hasAccount ? (
        <p className="mt-0.5 text-[13px] text-muted">
          Customers can pay online once we have a verified bank account to pay you into. Until then they pay you when you confirm the order.{" "}
          <Link href="/verify" className="font-semibold text-ink underline">Add your bank account</Link>
        </p>
      ) : (
        <label className="mt-2 flex items-center gap-2.5 text-[15px] font-semibold">
          <input type="checkbox" className="size-4" checked={state.online} disabled={busy} onChange={(e) => void save({ online: e.target.checked })} />
          Let customers pay online
        </label>
      )}
      {state.hasAccount && !state.live && state.online && <p className="mt-1 text-[13px] text-muted">Online payment is not switched on for the platform yet. Orders are paid on confirmation for now.</p>}
      <h3 className="mb-0 mt-4 text-[14px] font-bold">Card payment fee</h3>
      <p className="mt-0.5 text-[13px] text-muted">When a customer pays online, Paystack takes a small charge. Who should cover it?</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Who pays the card fee">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={state.payer === o.key}
            disabled={busy}
            onClick={() => void save({ payer: o.key })}
            className={cn("cursor-pointer rounded-[12px] border p-3 text-left disabled:opacity-60", state.payer === o.key ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}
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
