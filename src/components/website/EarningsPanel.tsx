"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { BuilderLoading } from "./builder/BuilderLoading";
import { fetchAllEarnings, type AllEarnings } from "@/lib/site-earnings";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
const STATUS: Record<string, string> = { successful: "Sent", processing: "Sending", failed: "Will retry" };

function day(iso: string | null) {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-NG", { day: "numeric", month: "short" }) : "";
}

const box = "rounded-[16px] border border-line bg-card p-4";
const label = "text-[12px] font-semibold uppercase tracking-wide text-muted";

/** Money from website orders and book sales together: what is waiting, what is on its way, what has been paid out. */
export function EarningsPanel() {
  const session = useSessionStatus();
  const [data, setData] = useState<AllEarnings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/earnings")}`);
    if (session !== "authenticated") return;
    let alive = true;
    fetchAllEarnings()
      .then((r) => alive && setData(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "We couldn't load your earnings."));
    return () => {
      alive = false;
    };
  }, [session]);

  const owed = (data?.waiting ?? 0) + (data?.onItsWay ?? 0);
  const sources = data
    ? [
        data.hasWebsite || data.website.waiting + data.website.onItsWay + data.website.paidOut > 0
          ? { name: "Website orders", href: "/account/website/orders", owed: data.website.waiting + data.website.onItsWay, paid: data.website.paidOut, note: "" }
          : null,
        { name: "Book sales", href: "/account/website/books", owed: data.books.waiting + data.books.onItsWay, paid: data.books.paidOut, note: data.books.sold > 0 ? `${data.books.sold} sold` : "" },
        data.events && data.events.sold > 0
          ? { name: "Events and forms", href: "/account/events", owed: data.events.waiting + data.events.onItsWay, paid: data.events.paidOut, note: `${data.events.sold} paid` }
          : null,
      ].filter((x): x is NonNullable<typeof x> => x !== null)
    : [];

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={studioHref("/studio")} className="text-sm font-semibold text-muted hover:text-ink">← Studio</Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Earnings</h1>
      <p className="mt-1 text-sm text-muted">Money from your website orders, book sales, events and forms. Rezlify holds it, then pays it into your bank account.</p>

      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {!error && !data && <BuilderLoading label="Loading your earnings…" />}

      {data && (
        <>
          {!data.hasBankAccount && (
            <div className={`${box} mt-4`}>
              <p className="font-bold">Add a bank account to get paid</p>
              <p className="mt-1 text-sm text-muted">
                {owed > 0 ? `You have ${naira(owed)} coming to you. ` : ""}Rezlify can’t send money until you verify your ID and add a bank account in your name. It takes a few minutes.
              </p>
              <Link href={studioHref("/account/website/payouts")} className="mt-3 inline-flex h-10 items-center rounded-[10px] bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Verify and add bank account</Link>
            </div>
          )}

          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className={box}>
              <dt className={label}>Waiting</dt>
              <dd className="mt-1 text-2xl font-extrabold">{naira(data.waiting)}</dd>
              <p className="mt-1 text-[13px] text-muted">Paid by customers. The timing for each is below.</p>
            </div>
            <div className={box}>
              <dt className={label}>On its way</dt>
              <dd className="mt-1 text-2xl font-extrabold">{naira(data.onItsWay)}</dd>
              <p className="mt-1 text-[13px] text-muted">Being sent to your bank account now.</p>
            </div>
            <div className={box}>
              <dt className={label}>Paid to you</dt>
              <dd className="mt-1 text-2xl font-extrabold">{naira(data.paidOut)}</dd>
              <p className="mt-1 text-[13px] text-muted">Already in your bank account.</p>
            </div>
          </dl>

          <p className="mt-3 text-[13px] text-muted">
            {data.releaseHours > 0 ? `Website orders are sent ${data.releaseHours} hours after you mark them done. ` : "Website orders are sent as soon as you mark them done. "}
            {data.bookReleaseHours > 0 ? `Book sales are sent ${data.bookReleaseHours} hours after the sale.` : "Book sales are sent as soon as they are paid."}
            {data.events && data.events.sold > 0
              ? data.eventReleaseWhen === "after_event"
                ? ` Event tickets are sent ${data.eventReleaseHours} hours after the event ends. Form payments are sent after ${data.eventReleaseHours} hours, at the end of that day.`
                : ` Ticket and form payments are sent ${data.eventReleaseHours} hours after payment.`
              : ""}
          </p>

          {data.refundsDue > 0 && (
            <p className="mt-4 rounded-[12px] bg-paper p-3 text-sm text-muted">
              {data.refundsDue} cancelled paid {data.refundsDue === 1 ? "order is" : "orders are"} being refunded to the customer by Rezlify. {data.refundsDue === 1 ? "It isn’t" : "They aren’t"} counted above.
            </p>
          )}

          <h2 className="mt-6 text-lg font-extrabold">Where it comes from</h2>
          <ul className="mt-2 divide-y divide-line rounded-[16px] border border-line bg-card">
            {sources.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <Link href={studioHref(s.href)} className="font-bold hover:underline">{s.name}</Link>
                  {s.note && <span className="ml-2 text-muted">{s.note}</span>}
                </span>
                <span className="text-right">
                  <span className="font-bold">{naira(s.owed)}</span> <span className="text-muted">to come</span>
                  <br />
                  <span className="text-[13px] text-muted">{naira(s.paid)} paid</span>
                </span>
              </li>
            ))}
          </ul>

          <h2 className="mt-6 text-lg font-extrabold">Recent payments to you</h2>
          {data.recent.length === 0 ? (
            <p className="mt-2 rounded-[12px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">Nothing has been sent yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line rounded-[16px] border border-line bg-card">
              {data.recent.map((p, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{p.label ?? (p.source === "book" ? "Book sale" : p.source === "event" ? "Event tickets" : "Website order")}</span>
                    <span className="text-[13px] text-muted">{p.source === "book" ? "Book" : p.source === "event" ? "Event" : "Website"} · {STATUS[p.status] ?? p.status} {day(p.at)}</span>
                  </span>
                  <span className="font-bold">{naira(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
