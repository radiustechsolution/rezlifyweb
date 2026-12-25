"use client";

import { useState } from "react";
import { makeDoorLink, stopDoorLink, type OwnerEvent } from "@/lib/events";
import { doorAddress } from "@/lib/events-host";
import { btn, card, input, primary, problem } from "./ui";

/** A link for the people at the entrance, so they never need the organiser's password. */
export function DoorLink({ event, onError }: { event: OwnerEvent; onError: (message: string) => void }) {
  const [token, setToken] = useState(event.doorToken ?? null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<string | null>) {
    setBusy(true);
    onError("");
    try {
      setToken(await work());
      setCopied(false);
    } catch (e) {
      onError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  async function share(url: string) {
    try {
      if (navigator.share) return await navigator.share({ title: `Door check-in: ${event.title}`, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {}
  }

  return (
    <section className={`${card} grid gap-2`}>
      <h2 className="m-0 text-[15px] font-extrabold">Door staff</h2>
      <p className="m-0 text-[13px] text-muted">Send one link to the people at the entrance. Their phones scan tickets, even if the network drops. They don&apos;t need your password.</p>
      {!token ? (
        <button type="button" disabled={busy} className={`${primary} justify-self-start`} onClick={() => void run(() => makeDoorLink(event.id))}>Make door link</button>
      ) : (
        <>
          <input readOnly aria-label="Door link" className={input} value={doorAddress(token)} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => void share(doorAddress(token))}>{copied ? "Copied" : "Send link"}</button>
            <a className={`${btn} no-underline`} href={doorAddress(token)} target="_blank" rel="noopener">Open scanner</a>
            <button type="button" disabled={busy} className={btn} onClick={() => { if (window.confirm("Turn this link off? Every phone using it stops.")) void run(async () => { await stopDoorLink(event.id); return null; }); }}>Turn off</button>
          </div>
          <p className="m-0 text-[13px] text-muted">Anyone with the link can check people in and see guest names, so send it only to your team.</p>
        </>
      )}
    </section>
  );
}
