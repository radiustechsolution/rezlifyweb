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
    <div className="mx-auto grid max-w-md gap-4 px-4 py-10">
      <h1 className="m-0 text-3xl font-extrabold tracking-[-0.02em]">Check a ticket</h1>
      <p className="m-0 text-muted">Type the code on the ticket to see if it is genuine.</p>
      <form onSubmit={send} className="grid gap-3">
        <input aria-label="Ticket code" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Ticket code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={300} required className="h-14 rounded-[14px] border border-line-strong bg-card px-4 font-mono text-lg tracking-widest text-ink" />
        <button type="submit" disabled={busy} className="h-14 rounded-full bg-brand-500 text-[16px] font-extrabold text-white disabled:opacity-50">{busy ? "Checking…" : "Check"}</button>
      </form>
      {error && <p role="alert" className="m-0 font-bold text-red-600">{error}</p>}
      {found && (
        <section role="status" className="overflow-hidden rounded-[16px] border border-line bg-card">
          <div className="px-5 py-4 text-white" style={{ background: good ? "#0a7a55" : "#b3261e" }}>
            <p className="m-0 text-xl font-extrabold">{found.event.kind === "form" && good ? "Genuine reference" : WORDS[found.status][0]}</p>
            <p className="m-0 text-sm">{found.event.kind === "form" && good ? "This response is on record." : WORDS[found.status][1]}{found.used_at ? ` Used ${when(found.used_at)}.` : ""}</p>
          </div>
          <dl className="m-0 grid gap-3 p-5 text-sm">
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
      )}
      <p className="m-0 text-[13px] text-muted">Buying a ticket from another person? A genuine code can be copied, and only the first one to show it gets in. It is safest to buy from the event page.</p>
    </div>
  );
}
