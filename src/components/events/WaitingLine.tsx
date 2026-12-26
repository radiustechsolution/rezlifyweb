"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Paint } from "./EventDesigns";

type Kept = { turn: string; at: number; total: number; perMinute: number };
type Given = { turn: string; wait_seconds: number; per_minute: number };

// A turn can be used for 15 minutes once it arrives. Ask for a new one a little before that.
const fresh = (k: Kept | null): k is Kept => k !== null && Date.now() < k.at + 14 * 60_000;

/** A visitor's place in the line for a busy sale. It is kept on the phone, so closing the page loses nothing. */
export function useLine(slug: string) {
  const key = `rz-turn-${slug}`;
  const [kept, setKept] = useState<Kept | null>(null);
  const [now, setNow] = useState(0);
  const mine = useRef<Kept | null>(null);
  const asking = useRef<Promise<Kept | null> | null>(null);
  const failed = useRef(0);

  const hold = useCallback((next: Kept | null) => {
    mine.current = next;
    setNow(Date.now());
    setKept(next);
    try {
      if (next) window.localStorage.setItem(key, JSON.stringify(next));
      else window.localStorage.removeItem(key);
    } catch {}
  }, [key]);

  /** The server's answer: how long from now. Counted on this phone's own clock. */
  const place = useCallback((given: Given) => {
    const before = mine.current;
    const next = { turn: given.turn, at: Date.now() + given.wait_seconds * 1000, total: before?.turn === given.turn ? before.total : given.wait_seconds, perMinute: given.per_minute };
    hold(next);
    return next;
  }, [hold]);

  const stored = useCallback((): Kept | null => {
    try {
      const found = JSON.parse(window.localStorage.getItem(key) ?? "null") as Kept | null;
      return fresh(found) ? found : null;
    } catch {
      return null;
    }
  }, [key]);

  /** Takes a turn, once. */
  const join = useCallback((): Promise<Kept | null> => {
    if (fresh(mine.current)) return Promise.resolve(mine.current);
    const old = stored();
    if (old) {
      hold(old);
      return Promise.resolve(old);
    }
    // A server that couldn't answer is not asked again with every tap.
    if (Date.now() - failed.current < 15_000) return Promise.resolve(null);
    asking.current ??= fetch(`/api/events/${slug}/line`, { method: "POST", headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => (r?.data ? place(r.data as Given) : null))
      .catch(() => null)
      .then((got) => {
        if (!got) failed.current = Date.now();
        return got;
      })
      .finally(() => {
        asking.current = null;
      });
    return asking.current;
  }, [slug, stored, hold, place]);

  // Someone who was waiting and reloaded the page is still waiting.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const old = stored();
      if (old) hold(old);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [stored, hold]);

  const left = kept ? Math.max(0, Math.ceil((kept.at - now) / 1000)) : 0;
  const ticking = left > 0;
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [ticking]);

  const clear = useCallback(() => hold(null), [hold]);

  return { turn: kept?.turn, left, total: kept?.total ?? 0, perMinute: kept?.perMinute ?? 0, waited: left === 0 && (kept?.total ?? 0) > 0, join, place, clear };
}

export function WaitingRoom({ slug, left, total, perMinute, p }: { slug: string; left: number; total: number; perMinute: number; p: Paint }) {
  const [closed, setClosed] = useState("");

  // Answered from the website's own store, so people waiting don't load the server.
  useEffect(() => {
    const ask = () => fetch(`/api/events/${slug}/status`).then((r) => (r.ok ? r.json() : null)).then((r) => r && setClosed(r.closed_reason ?? "")).catch(() => undefined);
    const every = window.setInterval(ask, 20_000);
    void ask();
    return () => window.clearInterval(every);
  }, [slug]);

  const ahead = Math.max(1, Math.ceil((left * perMinute) / 60));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const done = total > 0 ? Math.min(100, Math.max(3, Math.round((1 - left / total) * 100))) : 3;

  return (
    <section role="status" aria-label="You are in the line" className="grid scroll-mt-20 gap-3 p-6 text-center" style={{ background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` }} ref={(el) => { if (el && !el.dataset.seen) { el.dataset.seen = "1"; el.scrollIntoView({ block: "nearest" }); } }}>
      {closed ? (
        <p className="m-0 py-6 text-lg font-extrabold">{closed}</p>
      ) : (
        <>
          <h2 className="m-0 text-xl font-extrabold">You&apos;re in the line</h2>
          <p className="m-0 text-5xl font-extrabold tabular-nums" aria-hidden>{clock}</p>
          <p className="m-0 text-sm font-bold">About {ahead.toLocaleString("en-NG")} {ahead === 1 ? "person" : "people"} ahead of you</p>
          <div aria-hidden className="h-2 overflow-hidden rounded-full" style={{ background: p.line }}><div className="h-full rounded-full transition-all" style={{ width: `${done}%`, background: p.accent }} /></div>
          <p className="m-0 text-[13px]" style={{ color: p.soft }}>Many people are booking right now. Keep this page open; if it closes, open it again and you keep your place.</p>
        </>
      )}
    </section>
  );
}
