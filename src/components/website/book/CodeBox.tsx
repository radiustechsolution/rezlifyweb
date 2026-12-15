"use client";

import { useState } from "react";
import { checkCode, type CodeCheck } from "@/lib/book-discounts";
import { naira, nairaFromKobo } from "@/lib/book-sales";

const input = "block h-11 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-[15px] uppercase text-ink focus:border-ink/40 focus:outline-none";

/** "Have a discount code?" on the buying page. A good code shows the new price; the parent charges it. */
export function CodeBox({ token, price, applied, onApplied }: { token: string; price: number; applied: CodeCheck | null; onApplied: (c: CodeCheck | null) => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function apply() {
    if (!typed.trim()) return;
    setBusy(true);
    setError("");
    try {
      onApplied(await checkCode(token, typed.trim()));
    } catch (e) {
      onApplied(null);
      setError(e instanceof Error ? e.message : "That code could not be checked.");
    } finally {
      setBusy(false);
    }
  }

  if (applied) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-sand px-3 py-2 text-[13px]">
        <span><strong>{applied.code}</strong> takes {applied.percent}% off. You pay {nairaFromKobo(applied.final)} instead of {naira(price)}.</span>
        <button type="button" className="font-semibold underline" onClick={() => { onApplied(null); setTyped(""); }}>Remove</button>
      </div>
    );
  }

  if (!open) return <button type="button" className="m-0 border-0 bg-transparent p-0 text-left text-[13px] font-semibold underline" onClick={() => setOpen(true)}>Have a discount code?</button>;

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <input aria-label="Discount code" className={input} value={typed} maxLength={30} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }} placeholder="Code" autoComplete="off" />
        <button type="button" disabled={busy || !typed.trim()} onClick={() => void apply()} className="h-11 rounded-[10px] border border-line-strong px-4 text-[14px] font-bold disabled:opacity-50">{busy ? "Checking…" : "Apply"}</button>
      </div>
      {error && <p role="alert" className="m-0 text-[13px] font-semibold">{error}</p>}
    </div>
  );
}
