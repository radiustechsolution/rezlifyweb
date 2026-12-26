"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { EventView, MyTicket } from "@/lib/events";
import type { Paint } from "./EventDesigns";
import { ticketData } from "./ticket-data";

const clock = (at: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }).format(new Date(at));

async function codeFor(id: number, secret: string, window: number): Promise<string> {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(String(window)))), (b) => b.toString(16).padStart(2, "0")).join("");
  return `RZL.${id}.${window}.${sig.slice(0, 12)}`;
}

/** A ticket whose code keeps changing, made on the phone, so a picture of it soon stops working. */
export function LiveTicket({ event, ticket, p }: { event: EventView; ticket: MyTicket; p: Paint }) {
  const live = ticket.live!;
  const [now, setNow] = useState(0);
  // How far this phone's clock is from the server's.
  const [skew, setSkew] = useState(0);
  const [used, setUsed] = useState(ticket.checkedIn);
  const [qr, setQr] = useState("");

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, []);

  // Set the clock by the server's, now and whenever the guest comes back to this screen.
  useEffect(() => {
    let on = true;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      const asked = Date.now();
      const body = await fetch(`/api/events/${event.slug}/tickets/${ticket.code}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!on || !body?.data?.live) return;
      setSkew(body.data.live.now * 1000 + 500 - (asked + Date.now()) / 2);
      setUsed(Boolean(body.data.checked_in));
    };
    void ask();
    const back = () => void ask();
    document.addEventListener("visibilitychange", back);
    return () => {
      on = false;
      document.removeEventListener("visibilitychange", back);
    };
  }, [event.slug, ticket.code]);

  const at = now + skew;
  const slot = now ? Math.floor(at / 1000 / live.every) : 0;
  const left = now ? 1 - ((at / 1000) % live.every) / live.every : 1;

  useEffect(() => {
    if (!slot) return;
    let on = true;
    void codeFor(live.id, live.secret, slot)
      .then((text) => QRCode.toDataURL(text, { width: 640, margin: 2 }))
      .then((url) => on && setQr(url))
      .catch(() => on && setQr(""));
    return () => {
      on = false;
    };
  }, [slot, live.id, live.secret]);

  const d = ticketData(event, ticket, { qr: null, logo: null, banner: null });
  const facts = [d.ticket, d.seat].filter(Boolean).join(" · ");
  const when = [d.weekday, d.date, d.time].filter(Boolean).join(" · ");

  return (
    <section aria-label={`Your live ticket for ${event.title}`} className="overflow-hidden border bg-white text-center text-[#14201b]" style={{ borderColor: p.line, borderRadius: p.radius }}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm font-extrabold" style={{ background: p.accent, color: p.onAccent }}>
        <span className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-current" />Live ticket</span>
        <span className="font-mono tabular-nums">{now ? clock(at) : ""}</span>
      </div>
      <div className="grid justify-items-center gap-2 px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt="The code to scan at the entrance" className="aspect-square w-full max-w-[280px]" /> : <div className="grid aspect-square w-full max-w-[280px] place-items-center text-sm text-[#5d6b64]">Making your code…</div>}
        <div aria-hidden className="h-1.5 w-full max-w-[250px] overflow-hidden rounded-full bg-[#e8ece9]"><div className="h-full rounded-full" style={{ width: `${Math.round(left * 100)}%`, background: p.accent }} /></div>
        <p className="m-0 text-xl font-extrabold">{d.guest}</p>
        {facts && <p className="m-0 text-[15px] font-bold">{facts}</p>}
        <p className="m-0 text-sm font-semibold">{d.title}</p>
        {(when || d.place) && <p className="m-0 text-[13px] text-[#5d6b64]">{[when, d.place].filter(Boolean).join(" · ")}</p>}
      </div>
      <p className="m-0 border-t border-[#e8ece9] px-5 py-3 text-[13px] font-bold">{used ? "Checked in" : "Show this screen at the entrance. A screenshot or printout will not work."}</p>
    </section>
  );
}
