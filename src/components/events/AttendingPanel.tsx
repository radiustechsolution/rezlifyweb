"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BuilderLoading } from "@/components/website/builder/BuilderLoading";
import { ACCENTS, createEvent, eventLink, fetchEvents, removeEvent, saveEvent, type OwnerEvent } from "@/lib/events";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { cn } from "@/lib/utils";
import { FlyerSetup } from "./FlyerSetup";
import { btn, card, input, label, primary, problem } from "./ui";

/** Lagos time, for the date box. */
const toBox = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 16) : "");
const flyerLink = (e: OwnerEvent) => `${eventLink(e.slug)}/flyer`;

/** Studio → I Will Attend: flyers on their own, and the ones belonging to events. */
export function AttendingPanel() {
  const session = useSessionStatus();
  const [list, setList] = useState<OwnerEvent[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const all = await fetchEvents();
      setList(all.filter((e) => e.kind === "flyer" || e.flyerOn));
    } catch (e) {
      setError(problem(e));
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/account/attending")}`);
    if (session !== "authenticated") return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [session, load]);

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await work();
      await load();
      setNote(done);
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  const create = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const made = await createEvent({ kind: "flyer", title });
      setOpenId(made.id);
      setTitle("");
    }, "Now add your artwork, or keep the ready-made design.");
  };

  async function share(event: OwnerEvent) {
    const url = new URL(flyerLink(event), window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ title: event.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied.");
      }
    } catch {}
  }

  if (!list) return error ? <p className="text-center text-sm text-muted">{error}</p> : <BuilderLoading label="Opening your flyers…" />;

  const open = list.find((e) => e.id === openId);
  const messages = (
    <>
      {note && <p role="status" className="m-0 mt-3 rounded-[12px] bg-brand-500/10 px-4 py-3 text-sm font-bold">{note}</p>}
      {error && <p role="alert" className="m-0 mt-3 text-sm font-bold text-red-600">{error}</p>}
    </>
  );

  if (open) {
    return (
      <div>
        <button type="button" onClick={() => { setOpenId(null); setNote(""); setError(""); }} className="text-sm font-semibold text-muted hover:text-ink">← All flyers</button>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 text-2xl font-extrabold tracking-[-0.02em]">{open.title}</h1>
          <div className="flex gap-2">
            {open.status === "draft"
              ? <button type="button" className={primary} disabled={busy} onClick={() => void run(() => saveEvent(open.id, { status: "open" }), "Published. Share your link.")}>Publish</button>
              : <button type="button" className={primary} onClick={() => void share(open)}>Share link</button>}
          </div>
        </div>
        {messages}
        {open.kind === "flyer" && <Details key={open.id} event={open} busy={busy} onSave={(body) => void run(() => saveEvent(open.id, body), "Saved.")} />}
        <FlyerSetup key={`${open.id}:${open.flyer?.artUrl}`} event={open} onChanged={async (message) => { await load(); setNote(message); }} />
        {open.kind === "flyer" && (
          <button type="button" disabled={busy} className={cn(btn, "mt-6 text-red-600")} onClick={() => { if (window.confirm("Delete this flyer for good?")) void run(async () => { await removeEvent(open.id); setOpenId(null); }, "Deleted."); }}>Delete flyer</button>
        )}
      </div>
    );
  }

  return (
    <div>
      <h1 className="m-0 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">I Will Attend</h1>
      <p className="m-0 mt-1 text-sm text-muted">Make one flyer. Your guests add their own photo and name, and share it.</p>
      {messages}

      <form className={`${card} mt-5 grid gap-3 sm:grid-cols-[1fr_auto]`} onSubmit={create}>
        <input aria-label="Name of the event" required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name of the event" className={input} />
        <button type="submit" disabled={busy} className={primary}>Create flyer</button>
      </form>

      {list.length === 0 ? (
        <p className="mt-8 text-center text-sm text-muted">No flyers yet. Create your first one above.</p>
      ) : (
        <ul className="m-0 mt-5 grid list-none gap-3 p-0 sm:grid-cols-2">
          {list.map((e) => (
            <li key={e.id} className={card}>
              <p className="m-0 text-[17px] font-extrabold">{e.title}</p>
              <p className="m-0 mt-1 text-[13px] text-muted">{e.status === "draft" ? "Draft" : "Live"} · {e.flyersMade} made{e.kind === "event" ? " · From your event" : ""}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={() => { setOpenId(e.id); setNote(""); }}>Open</button>
                {e.status !== "draft" && <button type="button" className={btn} onClick={() => void share(e)}>Share link</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** What the ready-made design prints. */
function Details({ event, busy, onSave }: { event: OwnerEvent; busy: boolean; onSave: (body: unknown) => void }) {
  const [f, setF] = useState({ title: event.title, venue: event.venue ?? "", city: event.city ?? "", startsAt: toBox(event.startsAt), accent: event.theme?.accent ?? "#054f31" });
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });

  return (
    <form
      className={cn(card, "mt-5 grid gap-3 sm:grid-cols-2")}
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title: f.title, venue: f.venue || null, city: f.city || null, starts_at: f.startsAt ? `${f.startsAt}:00+01:00` : null, theme: { ...event.theme, accent: f.accent } });
      }}
    >
      <label className={cn(label, "sm:col-span-2")}>Event name<input required minLength={3} maxLength={120} className={input} value={f.title} onChange={set("title")} /></label>
      <label className={label}>Venue<input className={input} maxLength={160} value={f.venue} onChange={set("venue")} /></label>
      <label className={label}>City<input className={input} maxLength={80} value={f.city} onChange={set("city")} /></label>
      <label className={label}>Date and time<input type="datetime-local" className={input} value={f.startsAt} onChange={set("startsAt")} /></label>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-bold">Colour of the ready-made design</span>
        <div className="flex gap-3">
          {ACCENTS.map((hex) => <button key={hex} type="button" aria-label={`Colour ${hex}`} aria-pressed={f.accent === hex} onClick={() => setF({ ...f, accent: hex })} className={cn("size-9 rounded-full ring-offset-2 ring-offset-card", f.accent === hex ? "ring-2 ring-ink" : "ring-1 ring-line")} style={{ background: hex }} />)}
        </div>
      </div>
      <button type="submit" disabled={busy} className={cn(btn, "justify-self-start")}>Save details</button>
    </form>
  );
}
