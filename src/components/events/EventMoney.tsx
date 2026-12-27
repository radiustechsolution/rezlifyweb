"use client";

import { useEffect, useState } from "react";
import { fetchMoneyReport, moneyFile, naira, type MoneyReport, type OwnerEvent } from "@/lib/events";
import { studioHref } from "@/lib/studio-host";
import { btn, card, problem } from "./ui";

const stamp = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
const dayName = (date: string) => (date ? new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00Z`)) : "Date not recorded");
const count = (n: number, one: string) => `${n.toLocaleString("en-NG")} ${one}${n === 1 ? "" : "s"}`;
const heading = "m-0 text-[15px] font-extrabold";

/** One event's money, for its owner: where every naira went and what is still to come. */
export function EventMoney({ event }: { event: OwnerEvent }) {
  const [report, setReport] = useState<MoneyReport | null>(null);
  const [error, setError] = useState("");
  const [every, setEvery] = useState(false);

  useEffect(() => {
    let live = true;
    fetchMoneyReport(event.id)
      .then((r) => live && setReport(r))
      .catch((e) => live && setError(problem(e)));
    return () => {
      live = false;
    };
  }, [event.id]);

  if (error) return <p role="alert" className="mt-4 text-sm font-bold text-red-600">{error}</p>;
  if (!report) return <p className="mt-4 text-sm text-muted">Adding up the money…</p>;

  const t = report.totals;
  if (t.taken === 0) {
    return (
      <section className={`${card} mt-4 text-center`}>
        <p className="m-0 font-extrabold">No money has come in yet</p>
        <p className="m-0 mt-1 text-sm text-muted">{event.kind === "event" ? "Your report starts with the first paid ticket." : "Your report starts with the first payment."}</p>
      </section>
    );
  }

  const thing = event.kind === "event" ? "ticket" : "payment";
  const lines: [string, number, boolean][] = [
    ["Money taken", t.taken, false],
    ["Refunded", t.refunded, true],
    ["Rezlify commission", t.commission, true],
    ["Paystack charges", t.paystack, true],
  ];
  const most = Math.max(1, ...report.days.map((d) => d.taken));
  const days = every ? report.days : report.days.slice(0, 7);

  return (
    <div className="mt-4 grid gap-4">
      <section className={`${card} grid gap-4`}>
        <div>
          <p className="m-0 text-[13px] font-bold text-muted">Your money from this {event.kind === "event" ? "event" : "form"}</p>
          <p className="m-0 mt-1 text-[34px] font-extrabold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">{naira(t.yours)}</p>
          <p className="m-0 text-[13px] text-muted">{count(t.tickets, thing)} paid for{t.refundedTickets > 0 ? `, ${t.refundedTickets.toLocaleString("en-NG")} refunded` : ""}.</p>
        </div>
        <dl className="m-0 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {([["In your bank", t.sent], ["On the way", t.onTheWay], ["Still to come", t.waiting]] as [string, number][]).map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-2 rounded-[12px] bg-sand px-3 py-2.5 sm:block">
              <dt className="text-[13px] font-semibold text-muted">{name}</dt>
              <dd className="m-0 text-[17px] font-extrabold">{naira(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {report.waiting.length > 0 && (
        <section className={`${card} grid gap-2`}>
          <h2 className={heading}>Why some money is still to come</h2>
          {report.waiting.map((w) => (
            <p key={w.why} className="m-0 flex justify-between gap-3 border-t border-line pt-2 text-sm">
              <span>{w.why}{w.why.includes("Earnings") && <> <a href={studioHref("/account/website/earnings")} className="font-bold underline">Open Earnings</a></>}</span>
              <b className="shrink-0">{naira(w.amount)}</b>
            </p>
          ))}
        </section>
      )}

      <section className={`${card} grid gap-2`}>
        <h2 className={heading}>How it adds up</h2>
        {lines.filter(([, value, off]) => !off || value > 0).map(([name, value, off]) => (
          <p key={name} className="m-0 flex justify-between gap-3 border-t border-line pt-2 text-sm">
            <span>{name}</span>
            <span className="shrink-0 font-semibold">{off ? "− " : ""}{naira(value)}</span>
          </p>
        ))}
        <p className="m-0 flex justify-between gap-3 border-t-2 border-ink pt-2 text-[15px] font-extrabold">
          <span>Yours</span>
          <span className="shrink-0">{naira(t.yours)}</span>
        </p>
        {t.refunded > 0 && <p className="m-0 text-[13px] text-muted">Buyers got back {naira(t.sentBack)}. Paystack keeps its charge on a refunded payment.</p>}
      </section>

      {report.ticketTypes.length > 0 && (
        <section className={card}>
          <h2 className={heading}>By {event.kind === "event" ? "ticket" : "choice"}</h2>
          <table className="mt-2 w-full table-fixed border-collapse text-sm">
            <thead>
              <tr className="text-left text-[12px] text-muted">
                <th className="py-1.5 font-semibold">Name</th>
                <th className="w-14 py-1.5 text-right font-semibold">Sold</th>
                <th className="hidden py-1.5 text-right font-semibold sm:table-cell">Money taken</th>
                <th className="w-32 py-1.5 text-right font-semibold">Yours</th>
              </tr>
            </thead>
            <tbody>
              {report.ticketTypes.map((type, n) => (
                <tr key={`${type.name}${n}`} className="border-t border-line align-top">
                  <td className="py-2 pr-2 font-bold [overflow-wrap:anywhere]">{type.name}</td>
                  <td className="py-2 text-right">{type.tickets.toLocaleString("en-NG")}</td>
                  <td className="hidden py-2 text-right sm:table-cell">{naira(type.taken)}</td>
                  <td className="py-2 text-right font-semibold">{naira(type.yours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {report.days.length > 0 && (
        <section className={`${card} grid gap-2`}>
          <h2 className={heading}>By day</h2>
          {days.map((d) => (
            <div key={d.date} className="border-t border-line pt-2 text-sm">
              <p className="m-0 flex justify-between gap-3">
                <span>{dayName(d.date)} <span className="text-muted">· {count(d.tickets, thing)}</span></span>
                <span className="shrink-0 font-semibold">{naira(d.taken)}</span>
              </p>
              <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-sand"><div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, (d.taken / most) * 100)}%` }} /></div>
            </div>
          ))}
          {report.days.length > 7 && <button type="button" className="justify-self-start text-sm font-bold underline" onClick={() => setEvery((v) => !v)}>{every ? "Show fewer days" : `Show all ${report.days.length} days`}</button>}
        </section>
      )}

      {report.transfers.length > 0 && (
        <section className={`${card} grid gap-2`}>
          <h2 className={heading}>Sent to your bank</h2>
          {report.transfers.map((x, n) => (
            <div key={`${x.reference}${n}`} className="flex justify-between gap-3 border-t border-line pt-2 text-sm">
              <div className="min-w-0">
                <p className="m-0 font-bold">{x.state === "sent" ? stamp(x.at) : "On the way"}</p>
                <p className="m-0 text-[13px] text-muted [overflow-wrap:anywhere]">{[x.bank, x.reference].filter(Boolean).join(" · ")}</p>
              </div>
              <b className="shrink-0">{naira(x.amount)}</b>
            </div>
          ))}
        </section>
      )}

      <section className={`${card} grid gap-3`}>
        <h2 className={heading}>Download for Excel</h2>
        <div className="flex flex-wrap gap-2">
          <a className={`${btn} no-underline`} href={moneyFile(event.id, "summary")}>Summary, no names</a>
          <a className={`${btn} no-underline`} href={moneyFile(event.id, "payments")}>Every payment</a>
        </div>
        <p className="m-0 text-[13px] text-muted">The summary is safe to show a sponsor or partner. Every payment has buyers&apos; names and phone numbers, so keep it to yourself or your accountant.</p>
      </section>
    </div>
  );
}
