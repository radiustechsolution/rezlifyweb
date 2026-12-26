"use client";

import { useCallback, useEffect, useState } from "react";
import { checkIn, fetchPeople, type OwnerEvent, type People } from "@/lib/events";
import { OrganiserRefunds, PersonPayment } from "./OrganiserRefunds";
import { DoorLink } from "./DoorLink";
import { btn, card, input, primary, problem } from "./ui";

/** Everyone who registered: search, check in at the door, download. */
export function EventPeople({ event, onChanged }: { event: OwnerEvent; onChanged?: () => Promise<unknown> }) {
  const [people, setPeople] = useState<People | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const isEvent = event.kind === "event";

  const load = useCallback(async () => {
    try {
      setPeople(await fetchPeople(event.id, page, search));
    } catch (e) {
      setError(problem(e));
    }
  }, [event.id, page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function admit(value: string) {
    setError("");
    setNote("");
    try {
      const result = await checkIn(event.id, value);
      setNote(result.firstTime ? `${result.data.name} is checked in.` : `${result.data.name} was already checked in.`);
      setCode("");
      await load();
    } catch (e) {
      setError(problem(e));
    }
  }

  function refunded(message: string) {
    setNote(message);
    setTick((t) => t + 1);
    void load();
    void onChanged?.();
  }

  const labels = Object.fromEntries(event.questions.map((q) => [q.id, q.label]));

  return (
    <div className="mt-5 grid gap-4">
      {isEvent && (
        <form className={`${card} flex flex-wrap items-center gap-2`} onSubmit={(e) => { e.preventDefault(); void admit(code); }}>
          <input aria-label="Ticket code" placeholder="Ticket code at the door" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={`${input} max-w-60 font-mono`} required />
          <button type="submit" className={primary}>Check in</button>
          <span className="text-[13px] text-muted">Or tap Check in beside their name below.</span>
          {people && <span className="ml-auto text-sm font-bold">{people.checkedIn} checked in</span>}
        </form>
      )}
      {note && <p role="status" className="m-0 rounded-[12px] bg-brand-500/10 px-4 py-3 text-sm font-bold">{note}</p>}
      {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
      {isEvent && <DoorLink event={event} onError={setError} />}
      <OrganiserRefunds event={event} tick={tick} onDone={refunded} onError={setError} />
      <div className="flex flex-wrap gap-2">
        <input type="search" aria-label="Search" placeholder="Search name, phone, email or code" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`${input} max-w-80`} />
        <a className={btn} href={`/api/me/events/${event.id}/registrations.csv`} download>Download for Excel</a>
      </div>
      {!people ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : people.data.length === 0 ? (
        <p className="text-sm text-muted">{search ? "Nobody matches that." : "Nobody yet. Share your link."}</p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {people.data.map((r) => (
            <li key={r.id} className={card}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="m-0 font-bold">{r.name ?? `Response ${r.code}`}</p>
                  <p className="m-0 text-[13px] text-muted">{[r.phone, r.email, r.ticket, r.seat, isEvent || r.ticket ? r.code : null].filter(Boolean).join(" · ")}</p>
                </div>
                {isEvent && !r.refunded && (r.checkedInAt ? <span className="text-[13px] font-bold">Checked in</span> : <button type="button" className={btn} onClick={() => void admit(r.code)}>Check in</button>)}
              </div>
              <PersonPayment event={event} person={r} onDone={refunded} onError={setError} />
              {r.refunded && !r.payment && <p className="m-0 mt-1.5 text-[13px] font-semibold">Refunded</p>}
              {Object.entries(r.answers).map(([id, a]) => (
                <p key={id} className="m-0 mt-1.5 text-sm"><span className="text-muted">{labels[id] ?? "Removed question"}: </span>{Array.isArray(a) ? a.join(", ") : a}</p>
              ))}
            </li>
          ))}
        </ul>
      )}
      {people && people.lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {people.page} of {people.lastPage}</span>
          <button type="button" className={btn} disabled={page >= people.lastPage} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
