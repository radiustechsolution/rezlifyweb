"use client";

import { useState, type FormEvent } from "react";
import { primaryButton } from "./styles";

const field = "mt-1 w-full rounded-[10px] border border-line-strong bg-card px-3";

export function ReportWebsiteForm() {
  const [state, setState] = useState<"ready" | "sending" | "sent">("ready");
  const [error, setError] = useState("");

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/hosted-reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(res.status === 429 ? "Too many reports just now. Try again later." : (json?.message ?? "Something went wrong."));
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("ready");
    }
  }

  if (state === "sent") return <p role="status" className="mt-6 rounded-[12px] bg-brand-500/10 p-4 font-bold">Thank you. We will look at it.</p>;

  return (
    <form onSubmit={send} className="mt-6 grid gap-4">
      <label className="text-sm font-bold">Website address
        <input name="address" required maxLength={300} placeholder="name.sites.rezlify.com" className={`${field} h-11 font-normal`} />
      </label>
      <label className="text-sm font-bold">What is wrong with it?
        <textarea name="reason" required minLength={5} maxLength={1000} rows={5} className={`${field} py-2 font-normal`} />
      </label>
      <label className="text-sm font-bold">Your email, if you want a reply (optional)
        <input name="email" type="email" maxLength={190} className={`${field} h-11 font-normal`} />
      </label>
      {error ? <p role="alert" className="m-0 text-sm font-semibold text-red-700">{error}</p> : null}
      <button type="submit" disabled={state === "sending"} className={primaryButton}>{state === "sending" ? "Sending…" : "Send report"}</button>
    </form>
  );
}
