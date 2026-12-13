"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { BuilderLoading } from "./builder/BuilderLoading";
import { fetchEarnings, type Earnings } from "@/lib/site-earnings";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
const STATUS: Record<string, string> = { successful: "Sent", processing: "Sending", failed: "Will retry" };

function day(iso: string | null) {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-NG", { day: "numeric", month: "short" }) : "";
}

/** Money from orders customers paid online: what is waiting, what is on its way, what has been paid out. */
export function EarningsPanel() {
  const session = useSessionStatus();
  const [data, setData] = useState<Earnings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/earnings")}`);
    if (session !== "authenticated") return;
    let alive = true;
    fetchEarnings()
      .then((r) => alive && setData(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "We couldn't load your earnings."));
    return () => {
      alive = false;
    };
  }, [session]);

  const owed = (data?.waiting ?? 0) + (data?.onItsWay ?? 0);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">← Your website</Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Earnings</h1>
      <p className="mt-1 text-sm text-muted">Money from orders customers paid online. Rezlify holds it, then pays it into your bank account.</p>

      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {!error && !data && <BuilderLoading label="Loading your earnings…" />}

      {data && (
        <>
          {!data.hasBankAccount && owed > 0 && (
            <div className="mt-4 rounded-[14px] border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-bold">Add a bank account to get paid</p>
              <p className="mt-1">You have {naira(owed)} coming to you. Rezlify can’t send it until you verify your ID and add a bank account in your name.</p>
              <Link href={studioHref("/account/website/payouts")} className="mt-3 inline-flex h-10 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-3">Add bank account</Link>
            </div>
          )}

          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[16px] border border-line bg-card p-4">
              <dt className="text-[12px] font-semibold uppercase tracking-wide text-muted">Waiting</dt>
              <dd className="mt-1 text-2xl font-extrabold">{naira(data.waiting)}</dd>
              <p className="mt-1 text-[13px] text-muted">Paid by customers. Mark the order as done to start the clock.</p>
            </div>
            <div className="rounded-[16px] border border-line bg-card p-4">
              <dt className="text-[12px] font-semibold uppercase tracking-wide text-muted">On its way</dt>
              <dd className="mt-1 text-2xl font-extrabold">{naira(data.onItsWay)}</dd>
              <p className="mt-1 text-[13px] text-muted">{data.releaseHours > 0 ? `Sent ${data.releaseHours} hours after you mark an order done.` : "Sent as soon as you mark an order done."}</p>
            </div>
            <div className="rounded-[16px] border border-line bg-card p-4">
              <dt className="text-[12px] font-semibold uppercase tracking-wide text-muted">Paid to you</dt>
              <dd className="mt-1 text-2xl font-extrabold">{naira(data.paidOut)}</dd>
              <p className="mt-1 text-[13px] text-muted">Already in your bank account.</p>
            </div>
          </dl>

          {data.refundsDue > 0 && (
            <p className="mt-4 rounded-[12px] bg-paper p-3 text-sm text-muted">
              {data.refundsDue} cancelled paid {data.refundsDue === 1 ? "order is" : "orders are"} being refunded to the customer by Rezlify. {data.refundsDue === 1 ? "It isn’t" : "They aren’t"} counted above.
            </p>
          )}

          <h2 className="mt-6 text-lg font-extrabold">Recent payments to you</h2>
          {data.recent.length === 0 ? (
            <p className="mt-2 rounded-[12px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">Nothing has been sent yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line rounded-[16px] border border-line bg-card">
              {data.recent.map((p, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span>
                    <span className="font-bold tracking-wide">{p.code}</span>
                    <span className="ml-2 text-muted">{STATUS[p.status] ?? p.status} {day(p.sentAt)}</span>
                  </span>
                  <span className="font-bold">{naira(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-6 text-[13px] text-muted">
            <Link href="/account/website/orders" className="font-semibold underline">See your orders</Link> to check what you receive for each one.
          </p>
        </>
      )}
    </div>
  );
}
