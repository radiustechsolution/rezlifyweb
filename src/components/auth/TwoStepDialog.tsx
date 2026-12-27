"use client";

import { useState, type FormEvent } from "react";
import { useCodeAsk, type CodeAsk } from "@/lib/two-step";

/** The second step of signing in: the code that was emailed. */
export function TwoStepDialog() {
  const ask = useCodeAsk();
  return ask ? <Box key={ask.challenge} ask={ask} /> : null;
}

function Box({ ask }: { ask: CodeAsk }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function post(path: string, body: unknown) {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (!res) throw new Error("No internet connection. Please try again.");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((Object.values((data?.errors ?? {}) as Record<string, string[]>)[0]?.[0]) ?? data?.message ?? "Something went wrong.");
    return data;
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNote("");
    try {
      const data = await post("/api/auth/two-step", { challenge: ask.challenge, code });
      ask.done(data.user);
    } catch (x) {
      setError(x instanceof Error ? x.message : "Something went wrong.");
      setBusy(false);
    }
  }

  async function again() {
    setError("");
    try {
      await post("/api/auth/two-step-resend", { challenge: ask.challenge });
      setNote("A new code is on its way.");
    } catch (x) {
      setError(x instanceof Error ? x.message : "Something went wrong.");
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="two-step-title" className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4">
      <form onSubmit={send} className="grid w-full max-w-sm gap-3 rounded-[18px] border border-line bg-card p-6 text-ink">
        <h2 id="two-step-title" className="m-0 text-xl font-extrabold">Check your email</h2>
        <p className="m-0 text-sm text-muted">We sent a 6-digit code to {ask.email}.</p>
        <input aria-label="Sign-in code" autoFocus inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="h-14 rounded-[12px] border border-line-strong bg-card text-center font-mono text-2xl tracking-[0.4em] text-ink" />
        {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
        {note && <p role="status" className="m-0 text-sm font-bold">{note}</p>}
        <button type="submit" disabled={busy || code.length !== 6} className="h-12 rounded-full bg-brand-500 text-[15px] font-extrabold text-white disabled:opacity-50">{busy ? "Checking…" : "Sign in"}</button>
        <div className="flex justify-between text-sm font-bold">
          <button type="button" onClick={() => void again()} className="underline">Send a new code</button>
          <button type="button" onClick={ask.cancel} className="text-muted underline">Cancel</button>
        </div>
      </form>
    </div>
  );
}
