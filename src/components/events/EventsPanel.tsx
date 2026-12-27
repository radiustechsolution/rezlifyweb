"use client";

import { useCallback, useEffect, useState } from "react";
import { BuilderLoading } from "@/components/website/builder/BuilderLoading";
import { checkIn, createEvent, shareLink, fetchEvents, hostAgain, type OwnerEvent } from "@/lib/events";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { useActingAs } from "@/lib/team";
import { AiStart } from "./AiStart";
import { EventEditor } from "./EventEditor";
import { EventMoney } from "./EventMoney";
import { EventPeople } from "./EventPeople";
import { FlyerSetup } from "./FlyerSetup";
import { btn, card, input, primary, problem } from "./ui";

/** Studio → Events and forms: the list, and one event's editor and guest list. */
export function EventsPanel() {
  const session = useSessionStatus();
  const team = useActingAs();
  const [list, setList] = useState<OwnerEvent[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<"edit" | "people" | "money" | "flyer">("edit");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"event" | "form">("event");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const events = await fetchEvents();
      // Flyers made on their own live under I Will Attend.
      setList(events.filter((e) => e.kind !== "flyer"));
      return events;
    } catch (e) {
      setError(problem(e));
      return null;
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent(`/account/events${window.location.search}`)}`);
    if (session !== "authenticated") return;
    const timer = window.setTimeout(async () => {
      const events = await load();
      // Arriving from a guest's QR code: check them in.
      const query = new URLSearchParams(window.location.search);
      const code = query.get("checkin");
      const event = events?.find((e) => e.slug === query.get("slug"));
      if (code && events) {
        window.history.replaceState(null, "", window.location.pathname);
        if (!event) return setError("That ticket is for an event on another account.");
        try {
          const result = await checkIn(event.id, code);
          setNote(result.firstTime ? `${result.data.name} is checked in.` : `${result.data.name} was already checked in.`);
        } catch (e) {
          setError(problem(e));
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [session, load]);

  async function run(work: () => Promise<OwnerEvent>) {
    setBusy(true);
    setError("");
    try {
      const made = await work();
      await load();
      setOpenId(made.id);
      setTab("edit");
      setTitle("");
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  async function share(event: OwnerEvent) {
    const url = new URL(shareLink(event), window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ title: event.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied.");
      }
    } catch {}
  }

  if (!list) return error ? <p className="text-center text-sm text-muted">{error}</p> : <BuilderLoading label="Opening your events…" />;

  const open = list.find((e) => e.id === openId);
  const messages = (
    <>
      {note && <p role="status" className="m-0 mt-3 rounded-[12px] bg-brand-500/10 px-4 py-3 text-sm font-bold">{note}</p>}
      {error && <p role="alert" className="m-0 mt-3 text-sm font-bold text-red-600">{error}</p>}
    </>
  );

  if (open) {
    // Money is the owner's alone, and only there is something to show where tickets cost money or have sold.
    const hasMoney = !team && (open.money.sold > 0 || open.tickets.some((t) => t.priceNaira > 0));
    return (
      <div>
        <button type="button" onClick={() => { setOpenId(null); setNote(""); setError(""); }} className="text-sm font-semibold text-muted hover:text-ink">← All events and forms</button>
        <div className="mt-3 flex items-start justify-between gap-3">
          <h1 className="m-0 min-w-0 text-2xl font-extrabold tracking-[-0.02em] [overflow-wrap:anywhere]">{open.title}</h1>
          {open.status !== "draft" && <button type="button" className={`${btn} shrink-0`} onClick={() => void share(open)}>Share link</button>}
        </div>
        <div className="mt-3 flex max-w-full gap-1 overflow-x-auto rounded-[12px] bg-sand p-1 sm:inline-flex">
          {([["edit", "Edit"], ...(team?.role === "editor" ? [] : [["people", `${open.kind === "event" ? "Guests" : "Responses"} (${open.registered})`]]), ...(hasMoney ? [["money", "Money"]] : []), ...(open.kind === "event" ? [["flyer", "I will be attending"]] : [])] as [typeof tab, string][]).map(([key, name]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`h-9 flex-1 whitespace-nowrap rounded-[9px] px-4 text-sm font-bold sm:flex-none ${tab === key ? "border border-line bg-card text-ink" : "text-muted hover:text-ink"}`}>{name}</button>
          ))}
        </div>
        {open.suspended && <p className="mt-3 text-sm font-bold text-red-600">This page has been taken down. Contact Rezlify support.</p>}
        {messages}
        {tab === "money" && hasMoney ? (
          <EventMoney key={open.id} event={open} />
        ) : tab === "flyer" ? (
          <FlyerSetup key={`${open.id}:${open.flyer?.artUrl}`} event={open} onChanged={async (message) => { await load(); setNote(message); }} />
        ) : tab === "edit" || team?.role === "editor" ? (
          <EventEditor key={`${open.id}:${open.tickets.map((t) => t.id).join()}:${open.questions.map((q) => q.id).join()}`} event={open} onSaved={async (message) => { await load(); setNote(message); }} onDeleted={async () => { setOpenId(null); await load(); }} />
        ) : (
          <EventPeople event={open} onChanged={load} />
        )}
      </div>
    );
  }

  return (
    <div>
      <h1 className="m-0 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Events and forms</h1>
      <p className="m-0 mt-1 text-sm text-muted">Registration pages and forms, free or paid, with as many responses as you need.</p>
      {messages}

      <form className={`${card} mt-5 grid gap-3 sm:grid-cols-[auto_1fr_auto]`} onSubmit={(e) => { e.preventDefault(); void run(() => createEvent({ kind, title, tickets: kind === "event" ? [{ name: "Regular", price_naira: 0 }] : [] })); }}>
        <select aria-label="What to make" value={kind} onChange={(e) => setKind(e.target.value as "event" | "form")} className={input}>
          <option value="event">Event</option>
          <option value="form">Form</option>
        </select>
        <input aria-label="Name" required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "event" ? "Name of the event" : "Name of the form"} className={input} />
        <button type="submit" disabled={busy} className={primary}>Create</button>
      </form>
      <div className="mt-3"><AiStart onMade={async (made, message) => { await load(); setOpenId(made.id); setTab("edit"); setNote(message); }} /></div>

      {list.length === 0 ? (
        <p className="mt-8 text-center text-sm text-muted">Nothing yet. Create your first one above.</p>
      ) : (
        <ul className="m-0 mt-5 grid list-none gap-3 p-0 sm:grid-cols-2">
          {list.map((e) => (
            <li key={e.id} className={card}>
              <p className="m-0 text-[17px] font-extrabold">{e.title}</p>
              <p className="m-0 mt-1 text-[13px] text-muted">
                {e.kind === "event" ? "Event" : "Form"} · {e.status === "open" ? "Open" : e.status === "closed" ? "Closed" : "Draft"} · {e.registered} {e.kind === "event" ? "registered" : "responses"}
              </p>
              {Boolean(e.money.refundsWaiting) && (
                <button type="button" className="mt-2 rounded-full bg-brand-500/10 px-3 py-1.5 text-[13px] font-bold text-ink underline" onClick={() => { setOpenId(e.id); setTab("people"); setNote(""); }}>
                  {e.money.refundsWaiting === 1 ? "1 refund request" : `${e.money.refundsWaiting} refund requests`} waiting
                </button>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={() => { setOpenId(e.id); setTab("edit"); setNote(""); }}>Open</button>
                {e.status !== "draft" && <button type="button" className={btn} onClick={() => void share(e)}>Share link</button>}
                <button type="button" className={btn} disabled={busy} onClick={() => void run(() => hostAgain(e.id))}>{e.kind === "event" ? "Host again" : "Copy"}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
