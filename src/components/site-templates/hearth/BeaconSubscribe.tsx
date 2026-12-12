"use client";

import { useState } from "react";
import { sendEnquiry, StoreError } from "@/lib/site-store";

/** The email box in Beacon's footer: one email joined to a Subscribe button. The part before the @ is kept as the name. Each signup lands in the church's Enquiries inbox, marked "Email signup". */
export function BeaconSubscribe({ site, enabled }: { site: string; enabled: boolean }) {
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!enabled) return setError("This is a preview. The form works on your live website.");
    const mail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError("Enter a valid email address.");
    setError("");
    setBusy(true);
    try {
      await sendEnquiry(site, { name: mail.split("@")[0].slice(0, 80).padEnd(2, "-"), email: mail, service: "Email signup", website: trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof StoreError ? err.message : "We could not sign you up. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p role="status" className="m-0 text-[15px] font-bold" style={{ color: "var(--an-tx)" }}>✓ Thank you. You are on the list.</p>;

  return (
    <form onSubmit={submit} noValidate>
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      </div>
      <div className="flex">
        <input className="hr-input min-w-0 flex-1 !min-h-[44px] !rounded-r-none" placeholder="name@email.com" aria-label="Your email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" maxLength={160} />
        <button type="submit" disabled={busy} className="an-btn min-h-[44px] shrink-0 cursor-pointer border-0 px-5 text-[14px] font-bold disabled:opacity-60" style={{ background: "var(--an-tx)", color: "var(--an-bg)", borderRadius: "0 4px 4px 0" }}>{busy ? "…" : "Subscribe"}</button>
      </div>
      {error && <p role="alert" className="mb-0 mt-2 text-sm font-semibold" style={{ color: "#C2410C" }}>{error}</p>}
    </form>
  );
}
