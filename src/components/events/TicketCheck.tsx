"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { eventPageHref } from "@/lib/events-host";

type Found = {
  status: "valid" | "used" | "refunded" | "stopped";
  code: string;
  name: string | null;
  ticket: string | null;
  seat?: string | null;
  used_at: string | null;
  live?: boolean;
  event: { title: string; slug: string | null; kind: string; starts_at: string | null; venue: string | null; city: string | null };
};

const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

/** A code typed by hand, or a whole ticket link pasted in. */
const codeIn = (typed: string) => (typed.match(/[?&]t=([A-Za-z0-9]{10})(?![A-Za-z0-9])/)?.[1] ?? typed.replace(/[\s-]/g, "")).toUpperCase();

const WORDS = {
  valid: ["Genuine ticket", "It has not been used yet."],
  used: ["Already used", "Someone has been let in with this code."],
  refunded: ["Refunded", "This ticket no longer gets anyone in."],
  stopped: ["Event taken down", "Rezlify has stopped this event. Do not pay anyone for this ticket."],
} as const;

export function TicketCheck() {
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async (value: string) => {
    const code = codeIn(value);
    setFound(null);
    setError("");
    if (!/^[A-Z0-9]{10}$/.test(code)) return setError("A ticket code has 10 letters and numbers.");
    setBusy(true);
    try {
      const res = await fetch(`/api/tickets/${code}/check`);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message ?? "We couldn't check it. Please try again.");
      setFound(body.data);
    } catch (e) {
      setError(e instanceof TypeError ? "No internet connection. Please try again." : e instanceof Error ? e.message : "We couldn't check it.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) return;
    const timer = window.setTimeout(() => {
      setTyped(code);
      void check(code);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [check]);

  function send(e: FormEvent) {
    e.preventDefault();
    void check(typed);
  }

  const good = found?.status === "valid";

  return (
    <section className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:py-16">
      <div className="grid gap-4 lg:pt-6">
        <h1 className="m-0 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl lg:text-5xl">Check a ticket</h1>
        <p className="m-0 text-muted lg:text-lg">Type the code on the ticket to see if it is genuine.</p>
        <form onSubmit={send} className="mt-1 grid gap-3 sm:flex">
          <input aria-label="Ticket code" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Ticket code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={300} required className="h-14 w-full min-w-0 rounded-[14px] border border-line-strong bg-card px-4 font-mono text-lg tracking-widest text-ink sm:flex-1" />
          <button type="submit" disabled={busy} className="h-14 shrink-0 rounded-full bg-brand-500 px-9 text-[16px] font-extrabold text-white hover:bg-brand-600 disabled:opacity-50">{busy ? "Checking…" : "Check"}</button>
        </form>
        {error && <p role="alert" className="m-0 font-bold text-red-600">{error}</p>}
        <p className="m-0 text-[13px] text-muted">10 letters and numbers, printed beside the QR code. You can also paste a ticket link.</p>
      </div>

      {found ? (
        <section role="status" className="overflow-hidden rounded-[16px] border border-line bg-card">
          <div className="px-5 py-5 text-white sm:px-6" style={{ background: good ? "#0a7a55" : "#b3261e" }}>
            <p className="m-0 text-2xl font-extrabold">{found.event.kind === "form" && good ? "Genuine reference" : WORDS[found.status][0]}</p>
            <p className="m-0 text-sm">{found.event.kind === "form" && good ? "This response is on record." : WORDS[found.status][1]}{found.used_at ? ` Used ${when(found.used_at)}.` : ""}</p>
          </div>
          <dl className="m-0 grid gap-3 p-5 text-sm sm:p-6">
            {[
              ["Event", found.event.title],
              ["Date", found.event.starts_at ? when(found.event.starts_at) : null],
              ["Place", [found.event.venue, found.event.city].filter(Boolean).join(", ")],
              ["Ticket", found.ticket],
              ["Seat", found.seat],
              ["In the name of", found.name],
              ["Code", found.code],
            ].map(([term, value]) => value ? (
              <div key={term} className="flex justify-between gap-4">
                <dt className="text-muted">{term}</dt>
                <dd className="m-0 text-right font-bold">{value}</dd>
              </div>
            ) : null)}
          </dl>
          {found.live && found.status === "valid" && <p className="m-0 border-t border-line px-5 py-3 text-center text-[13px] font-bold">This event uses live tickets. Only the live screen on the ticket page gets in, not a picture of it.</p>}
          {found.event.slug && <a href={eventPageHref(found.event.slug)} className="block border-t border-line px-5 py-3 text-center text-sm font-bold text-ink underline">Open the event page</a>}
        </section>
      ) : (
        <WhereTheCodeIs />
      )}
    </section>
  );
}

/** A drawing of a ticket, to show which letters to type. The QR squares are only for show. */
function WhereTheCodeIs() {
  return (
    <figure className="m-0 grid justify-items-center gap-3 rounded-[20px] bg-[#f6f6f7] px-5 py-8 sm:py-10">
      <div aria-hidden="true" className="w-full max-w-sm overflow-hidden rounded-[16px] border border-[#e0e3e1] bg-white">
        <div className="grid gap-2 bg-[#0b0f0e] px-5 py-5">
          <span className="h-3.5 w-3/5 rounded-full bg-white/85" />
          <span className="h-2.5 w-2/5 rounded-full bg-white/40" />
        </div>
        <div className="grid gap-2 px-5 py-4">
          <span className="h-2.5 w-4/5 rounded-full bg-[#e6e8e7]" />
          <span className="h-2.5 w-1/2 rounded-full bg-[#e6e8e7]" />
        </div>
        <div className="flex items-center gap-4 border-t border-dashed border-[#cfd3d1] px-5 py-4">
          <svg width="76" height="76" viewBox="0 0 11 11" className="shrink-0" fill="#0b0f0e" shapeRendering="crispEdges">
            <path d="M0 0h4v4H0zm1 1v2h2V1zM7 0h4v4H7zm1 1v2h2V1zM0 7h4v4H0zm1 1v2h2V8zM5 0h1v2H5zM5 3h1v2H5zM0 5h2v1H0zM3 5h2v1H3zM6 5h1v2H6zM8 5h3v1H8zM5 7h1v1H5zM7 7h2v2H7zM10 7h1v2h-1zM5 9h2v1H5zM9 10h2v1H9zM6 10h1v1H6z" />
          </svg>
          <p className="m-0 rounded-[10px] border-2 border-brand-500 px-3 py-1.5 font-mono text-xl font-bold leading-tight tracking-widest">AB12CD<br />34EF</p>
        </div>
      </div>
      <figcaption className="text-center text-[13px] font-bold text-muted">The code is the 10 letters and numbers beside the QR code.</figcaption>
    </figure>
  );
}
