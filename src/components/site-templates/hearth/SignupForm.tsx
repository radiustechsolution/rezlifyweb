"use client";

import { useState } from "react";
import { sendEnquiry, StoreError } from "@/lib/site-store";

/** A name and an email. Each signup lands in the church's Enquiries inbox, marked "Email signup". */
export function SignupForm({ site, enabled, buttonLabel, thanks, note, compact }: { site: string; enabled: boolean; buttonLabel: string; thanks: string; note: string; compact?: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled) return setError("This is a preview. The form works on your live website.");
    if (name.trim().length < 2) return setError("Tell us your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email address.");
    setError("");
    setBusy(true);
    try {
      await sendEnquiry(site, { name, email: email.trim(), service: "Email signup", website: trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof StoreError ? err.message : "We could not sign you up. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <p role="status" className="m-0 text-lg font-bold" style={{ color: "var(--an-tx)" }}>✓ {thanks}</p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={compact ? "flex w-full flex-col gap-3 md:flex-row md:flex-wrap md:items-center" : "mx-auto flex w-full max-w-[560px] flex-col gap-3"}>
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      </div>
      <div className={compact ? "flex flex-1 flex-col gap-3 sm:flex-row" : "flex flex-col gap-3 sm:flex-row"}>
        <input className="hr-input sm:flex-1" placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
        <input className="hr-input sm:flex-1" placeholder="Your email" aria-label="Your email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" maxLength={160} />
      </div>
      {error && <p role="alert" className="m-0 text-sm font-semibold md:basis-full" style={{ color: "#C2410C" }}>{error}</p>}
      <button type="submit" disabled={busy} className={`an-btn min-h-12 cursor-pointer rounded-full border-0 text-base font-bold disabled:opacity-60 ${compact ? "px-8" : ""}`} style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
        {busy ? "Signing you up…" : buttonLabel}
      </button>
      {note && <span className="text-[13px] md:basis-full" style={{ color: "var(--an-mu)" }}>{note}</span>}
    </form>
  );
}
