"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { studioHref } from "@/lib/studio-host";
import { useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";
import { fetchPublishing, naira, openPaystack, startPublishPayment, stateLabel, waitForPayment, type Publishing, type PublishingSite } from "@/lib/site-publishing";
import { BuilderLoading } from "./builder/BuilderLoading";

const TONE = { good: "bg-green-100 text-green-900", warn: "bg-amber-100 text-amber-900", bad: "bg-red-100 text-red-900", plain: "bg-sand text-muted" } as const;
const primary = "inline-flex h-11 items-center justify-center rounded-[12px] bg-ink px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";

/** "Renew and publish": every website with where it stands, and one payment for the ones ticked. Also where Paystack's own page sends people back to. */
export function PublishManager() {
  const session = useSessionStatus();
  const [info, setInfo] = useState<Publishing | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await fetchPublishing();
      setInfo(next);
      setError("");
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load your websites.");
      return null;
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session !== "authenticated") return;
    const timer = window.setTimeout(async () => {
      const ref = new URLSearchParams(window.location.search).get("pay");
      if (ref && /^PB-[A-Z0-9]{12}$/.test(ref)) {
        setMessage("Confirming your payment…");
        window.history.replaceState(null, "", window.location.pathname);
        try {
          const result = await waitForPayment(ref);
          setInfo(result);
          setMessage(result.status === "paid" ? "Paid. Thank you. Your websites are covered." : result.status === "failed" ? "That payment didn't go through. You were not charged." : "We haven't heard from Paystack yet. If you were charged, this page updates in a minute or two.");
          return;
        } catch (e) {
          setMessage(e instanceof Error ? e.message : "We couldn't confirm the payment.");
        }
      }
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [session, load]);

  async function pay() {
    if (picked.length === 0) return;
    setBusy(true);
    setMessage("");
    try {
      const started = await startPublishPayment(picked);
      const outcome = await openPaystack(started);
      if (outcome === "redirected") return;
      if (outcome === "closed") {
        setMessage("The payment window was closed. Nothing was charged.");
        return;
      }
      setMessage("Confirming your payment…");
      const result = await waitForPayment(started.reference);
      setInfo(result);
      setPicked([]);
      setMessage(result.status === "paid" ? "Paid. Thank you. Your websites are covered." : result.status === "failed" ? "That payment didn't go through. You were not charged." : "We haven't heard from Paystack yet. If you were charged, this page updates in a minute or two.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="text-center text-sm text-muted">{error}</p>;
  if (!info) return <BuilderLoading label="Loading your websites…" />;

  const payable = info.sites.filter((s) => !!s.name);
  const due = payable.filter((s) => s.state === "ending" || s.state === "grace" || s.state === "paused" || s.state === "unpaid");
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={studioHref("/account/websites")} className="text-sm font-semibold text-muted hover:text-ink">← Your websites</Link>
      <h1 className="m-0 mt-4 text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[40px]">Renew and publish</h1>

      {info.free ? (
        <p className="m-0 mt-2 text-sm text-muted">{info.charging ? "Your account publishes for free. There is nothing to pay." : "Publishing is free right now. There is nothing to pay."}</p>
      ) : (
        <p className="m-0 mt-2 text-sm text-muted">
          {naira(info.price)} keeps a website online for {info.months} months. Tick the ones you want and pay once. A website that runs out stays online for {info.graceDays} days, then pauses until it is renewed. Nothing is deleted.
        </p>
      )}

      {message ? <p role="status" className="mt-4 rounded-[12px] bg-sand px-4 py-3 text-sm font-semibold">{message}</p> : null}

      {!info.free && due.length > 0 && picked.length === 0 ? (
        <button type="button" onClick={() => setPicked(due.map((s) => s.id))} className="mt-4 text-sm font-semibold text-brand-500 hover:underline">
          Tick every website that needs renewing ({due.length})
        </button>
      ) : null}

      <ul className="m-0 mt-4 list-none space-y-3 p-0">
        {info.sites.map((s: PublishingSite) => {
          const st = stateLabel(s);
          const can = !info.free && !!s.name;
          return (
            <li key={s.id} className="flex items-center gap-3 rounded-[18px] border border-line bg-card p-4 shadow-card">
              {can ? (
                <input type="checkbox" aria-label={`Pay for ${s.title}`} checked={picked.includes(s.id)} onChange={() => toggle(s.id)} className="size-5 shrink-0 accent-brand-500" />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[16px] font-extrabold">{s.title}</p>
                <p className="m-0 truncate text-[13px] text-muted">{s.name ? `${s.name}.rezlify.com` : "No address yet. Add one in the builder to publish."}</p>
              </div>
              <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", TONE[st.tone])}>{st.label}</span>
            </li>
          );
        })}
      </ul>

      {!info.free ? (
        <div className="sticky bottom-4 mt-6">
          <button type="button" disabled={busy || picked.length === 0} onClick={() => void pay()} className={cn(primary, "w-full shadow-lift sm:w-auto")}>
            {busy ? "Please wait…" : picked.length === 0 ? "Tick the websites to pay for" : `Pay ${naira(info.price * picked.length)} for ${picked.length} ${picked.length === 1 ? "website" : "websites"}`}
          </button>
        </div>
      ) : null}
    </div>
  );
}
