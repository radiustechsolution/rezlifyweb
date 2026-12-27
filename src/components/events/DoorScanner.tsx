"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DoorClosed, fetchDoorStatus, randomId, sendScan, undoScan, type DoorResult, type DoorStatus } from "@/lib/door";
import { CHECK_HREF } from "@/lib/events-host";
import { studioHref } from "@/lib/studio-host";
import { EventsFrame, EventsNav } from "./EventsFrame";

type Shown = { good: boolean; title: string; name: string | null; seat?: string | null; detail: string; retry?: string; override?: string; undo?: string };

const clock = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

/** The entrance: scan with the camera or type a code. Nobody is approved without the server's answer. */
export function DoorScanner() {
  const [token, setToken] = useState<string | null>(null);
  const [gate, setGate] = useState("");
  const [name, setName] = useState("");
  const [data, setData] = useState<DoorStatus | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [log, setLog] = useState<(Shown & { at: string })[]>([]);
  const [online, setOnline] = useState(true);
  const [checking, setChecking] = useState(false);
  const [closed, setClosed] = useState("");
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const busy = useRef(false);
  // A scan with no answer keeps its number, so asking again can't turn "let in" into "already used".
  const unanswered = useRef<Record<string, string>>({});

  const refresh = useCallback(async () => {
    if (!token || !gate) return;
    try {
      setData(await fetchDoorStatus(token));
      setOnline(true);
    } catch (e) {
      if (e instanceof DoorClosed) setClosed(e.message);
      else setOnline(false);
    }
  }, [token, gate]);

  // The link's secret is after the #, which is never sent to a server in the address.
  useEffect(() => {
    const read = () => {
      const found = window.location.hash.slice(1);
      setToken(/^[A-Za-z0-9]{40}$/.test(found) ? found : "");
      try {
        setGate(window.localStorage.getItem("rz-door-gate") ?? "");
      } catch {}
    };
    const timer = window.setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", read);
    };
  }, []);

  useEffect(() => {
    if (!token || !gate) return;
    const soon = window.setTimeout(() => void refresh(), 0);
    const every = window.setInterval(() => void refresh(), 10_000);
    const back = () => void refresh();
    const gone = () => setOnline(false);
    window.addEventListener("online", back);
    window.addEventListener("offline", gone);
    return () => {
      window.clearTimeout(soon);
      window.clearInterval(every);
      window.removeEventListener("online", back);
      window.removeEventListener("offline", gone);
    };
  }, [token, gate, refresh]);

  // Earlier versions kept a guest list on the phone. Remove it.
  useEffect(() => {
    try {
      window.indexedDB?.deleteDatabase("rz-door");
      void window.caches?.delete("rz-door-v1");
    } catch {}
  }, []);

  const show = useCallback((result: Shown) => {
    setShown(result);
    setLog((l) => [{ ...result, at: new Date().toISOString() }, ...l].slice(0, 8));
    navigator.vibrate?.(result.good ? 80 : [150, 80, 150]);
  }, []);

  const fromServer = useCallback((r: DoorResult): Shown => {
    const detail = [r.ticket, r.result === "used" && r.at ? `Let in ${clock(r.at)}${r.gate ? ` by ${r.gate.replace(/ \([a-f0-9]{4}\)$/, "")}` : ""}` : null].filter(Boolean).join(" · ");
    const title = { in: "Let in", used: "Already used", refunded: "Refunded. Do not let in", unknown: "Not a ticket for this event", not_live: "Not the live screen" }[r.result];
    const help = r.result === "not_live" ? "Ask them to open their ticket page. If they can't, check their ID against this name." : "";
    return { good: r.result === "in", title, name: r.name, seat: r.seat, detail: [detail, help].filter(Boolean).join(". "), undo: r.result === "in" ? r.ref : undefined };
  }, []);

  const admit = useCallback(async (raw: string, override = false) => {
    if (!token || !data || busy.current) return;
    // A live ticket's changing code goes to the server as it is.
    const live = raw.match(/^RZL\.(\d{1,12})\.\d{1,12}\.[0-9a-f]{12}$/i);
    const linked = raw.match(/[?&]t=([A-Za-z0-9]{10})(?![A-Za-z0-9])/)?.[1];
    const found = live ? raw : (linked ?? raw.replace(/[\s-]/g, "")).toUpperCase();
    const slug = raw.match(/\/e\/([a-z0-9-]+)/)?.[1];
    if (!live && !/^[A-Z0-9]{10}$/.test(found)) return show({ good: false, title: "Not a ticket", name: null, detail: "This is not a Rezlify ticket code." });
    if (slug && slug !== data.event.slug) return show({ good: false, title: "Ticket for another event", name: null, detail: "" });

    busy.current = true;
    setChecking(true);
    setShown(null);
    const key = live ? `live-${live[1]}` : found;
    const ref = (unanswered.current[key] ??= randomId());
    try {
      const result = await sendScan(token, gate, { code: found, at: new Date().toISOString(), ref, override });
      delete unanswered.current[key];
      setOnline(true);
      show({ ...fromServer(result), override: result.result === "not_live" ? found : undefined });
      void refresh();
    } catch (e) {
      if (e instanceof DoorClosed) return setClosed(e.message);
      setOnline(false);
      show({ good: false, title: "Not approved yet", name: null, detail: "No network. Don't let them in until this shows Let in.", retry: found, override: override ? found : undefined });
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }, [token, gate, data, show, fromServer, refresh]);

  async function wrongPerson(ref: string) {
    if (!token || busy.current) return;
    busy.current = true;
    setChecking(true);
    setShown(null);
    try {
      await undoScan(token, ref);
      show({ good: false, title: "Not let in", name: null, detail: "The ticket is unused again." });
      void refresh();
    } catch (e) {
      if (e instanceof DoorClosed) return setClosed(e.message);
      show({ good: false, title: "Could not undo", name: null, detail: e instanceof Error ? e.message : "", undo: ref });
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }

  async function startCamera() {
    setError("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
      setCamera(true);
      void (navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<unknown> } }).wakeLock?.request("screen").catch(() => undefined);
    } catch {
      setError("The camera did not open. Allow the camera for this site, or type the code.");
    }
  }

  function stopCamera() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamera(false);
  }

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  // Look at a few frames a second. A ticket held in front of the camera counts once.
  const reader = useRef(admit);
  useEffect(() => {
    reader.current = admit;
  }, [admit]);
  useEffect(() => {
    const view = video.current;
    if (!camera || !view || !stream.current) return;
    view.srcObject = stream.current;
    void view.play().catch(() => undefined);
    const canvas = document.createElement("canvas");
    const draw = canvas.getContext("2d", { willReadFrequently: true });
    let last = { text: "", seen: 0 };
    const timer = window.setInterval(() => {
      if (!draw || view.readyState < 2 || !view.videoWidth || busy.current) return;
      const width = Math.min(640, view.videoWidth);
      const height = Math.round((view.videoHeight * width) / view.videoWidth);
      canvas.width = width;
      canvas.height = height;
      draw.drawImage(view, 0, 0, width, height);
      const found = jsQR(draw.getImageData(0, 0, width, height).data, width, height, { inversionAttempts: "dontInvert" })?.data;
      if (!found) return;
      // A live code changes while the phone is still held up: it is the same ticket.
      const same = found.startsWith("RZL.") ? found.split(".", 2).join(".") : found;
      const fresh = same !== last.text || Date.now() - last.seen > 3000;
      last = { text: same, seen: Date.now() };
      if (fresh) void reader.current(found);
    }, 200);
    return () => window.clearInterval(timer);
  }, [camera]);

  function typed(e: FormEvent) {
    e.preventDefault();
    void admit(code);
    setCode("");
  }

  const field = "h-13 w-full min-w-0 rounded-[12px] border border-[#c9d0cc] bg-white px-4 py-3 text-[16px]";
  const big = "h-14 rounded-full bg-[#0a7a55] text-[16px] font-extrabold text-white disabled:opacity-50";
  const panel = "rounded-[20px] border border-[#e6e8e7] bg-white p-4 sm:p-6";

  if (token === null) return <EventsFrame current="door"><p className="m-0 px-4 py-16 text-center text-muted">Opening…</p></EventsFrame>;
  if (!token || closed) {
    return (
      <EventsFrame current="door">
        <section className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div className="grid content-start gap-4">
            <h1 className="m-0 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">Door check-in</h1>
            <p role={closed ? "alert" : undefined} className="m-0 text-muted lg:text-lg">{closed || "Open this page with the door link the organiser sent you."}</p>
            <a href={CHECK_HREF} className="flex h-12 items-center justify-center justify-self-start rounded-full border border-[#c9d0cc] px-6 text-sm font-extrabold text-ink no-underline">Only checking one ticket?</a>
          </div>
          <div className="rounded-[20px] bg-[#f6f6f7] p-6 sm:p-8">
            <h2 className="m-0 text-lg font-extrabold">Organisers: how to get the link</h2>
            <ol className="m-0 mt-4 grid list-none gap-3 p-0 text-sm">
              {["Open your event in Studio.", "Go to Guests and find Door staff.", "Tap Make door link, then send it to your team."].map((step, n) => (
                <li key={step} className="flex items-center gap-3"><span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#0b0f0e] text-[13px] font-extrabold text-white">{n + 1}</span>{step}</li>
              ))}
            </ol>
            <a href={studioHref("/account/events")} className="mt-5 flex h-12 items-center justify-center rounded-full bg-[#0a7a55] text-sm font-extrabold text-white no-underline">Open my events</a>
          </div>
        </section>
      </EventsFrame>
    );
  }

  if (!gate) {
    return (
      <EventsFrame current="door">
        <section className="mx-auto max-w-md px-4 py-10 lg:py-20">
          <div className={`${panel} grid gap-4`}>
            <h1 className="m-0 text-2xl font-extrabold">Name this device</h1>
            <p className="m-0 text-[#5d6b64]">So the organiser knows who let each person in.</p>
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const label = `${name.trim()} (${randomId().slice(0, 4)})`;
                try {
                  window.localStorage.setItem("rz-door-gate", label);
                } catch {}
                setGate(label);
              }}
            >
              <input aria-label="Name of this device" required minLength={2} maxLength={40} placeholder="Gate 1, or your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
              <button type="submit" className={big}>Start</button>
            </form>
          </div>
        </section>
      </EventsFrame>
    );
  }

  const share = data && data.total > 0 ? Math.min(100, Math.round((data.in / data.total) * 100)) : 0;

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f6f7] text-[#14201b]">
      <EventsNav current="door" newTab />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 lg:py-8">
        <header className="grid gap-3 md:grid-cols-[minmax(0,1fr)_18rem] md:items-end md:gap-8">
          <div className="grid gap-1">
            <h1 className="m-0 text-xl font-extrabold lg:text-3xl">{data?.event.title ?? "Door check-in"}</h1>
            <p className="m-0 text-[13px] text-[#5d6b64]">{gate.replace(/ \([a-f0-9]{4}\)$/, "")} · <span className="font-bold" style={{ color: online ? "#0a7a55" : "#b3261e" }}>{online ? "Online" : "No network"}</span></p>
          </div>
          {data && (
            <div className="grid gap-1.5">
              <p className="m-0 text-lg font-extrabold md:text-right">{data.in} of {data.total} in</p>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-[#e0e3e1]"><div className="h-full rounded-full bg-[#0a7a55]" style={{ width: `${share}%` }} /></div>
            </div>
          )}
        </header>
        {!online && <p role="alert" className="m-0 mt-4 rounded-[12px] border-2 border-[#b3261e] bg-white p-3 text-sm font-bold text-[#b3261e]">No network. Nobody can be approved until it is back.</p>}
        {error && <p role="alert" className="m-0 mt-4 text-sm font-bold text-[#b3261e]">{error}</p>}

        {!data ? (
          <p className="m-0 mt-6 text-[#5d6b64]">Connecting…</p>
        ) : (
          /* On a phone the answer sits above the camera. On a wide screen the camera is on the left, the answer beside it. */
          <div className="mt-4 grid items-start gap-4 lg:mt-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-6">
            <div className="grid gap-4 lg:col-start-2 lg:row-start-1">
              {shown && (
                <section role="status" className="grid gap-1 rounded-[20px] p-5 text-center text-white lg:min-h-64 lg:content-center lg:p-8" style={{ background: shown.good ? "#0a7a55" : "#b3261e" }}>
                  <p className="m-0 text-3xl font-extrabold lg:text-5xl">{shown.title}</p>
                  {shown.name && <p className="m-0 text-xl font-bold lg:text-2xl">{shown.name}</p>}
                  {shown.seat && <p className="m-0 text-2xl font-extrabold">{shown.seat}</p>}
                  {shown.detail && <p className="m-0 text-sm">{shown.detail}</p>}
                  {shown.retry && <button type="button" onClick={() => void admit(shown.retry!, Boolean(shown.override))} className="mt-2 h-12 rounded-full bg-white text-[16px] font-extrabold text-[#b3261e]">Try again</button>}
                  {shown.override && !shown.retry && <button type="button" onClick={() => void admit(shown.override!, true)} className="mt-2 h-12 rounded-full bg-white text-[16px] font-extrabold text-[#b3261e]">I checked their ID, let in</button>}
                  {shown.undo && <button type="button" onClick={() => void wrongPerson(shown.undo!)} className="mt-2 h-12 rounded-full border-2 border-white text-[15px] font-extrabold text-white">Wrong ID, don’t let in</button>}
                </section>
              )}
              {checking && <p role="status" className="m-0 rounded-[20px] border border-[#c9d0cc] bg-white p-5 text-center text-xl font-extrabold lg:flex lg:min-h-64 lg:items-center lg:justify-center">Checking…</p>}
              {!shown && !checking && <p className="m-0 hidden min-h-64 items-center justify-center rounded-[20px] border-2 border-dashed border-[#cfd3d1] bg-white p-8 text-center text-lg font-bold text-[#5d6b64] lg:flex">Ready for the next ticket</p>}
            </div>

            <div className={`${panel} grid gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1`}>
              {camera ? (
                <div className="grid gap-2">
                  <video ref={video} muted playsInline className="aspect-square w-full rounded-[16px] bg-black object-cover lg:aspect-[4/3]" />
                  <button type="button" onClick={stopCamera} className="text-sm font-bold underline">Turn camera off</button>
                </div>
              ) : (
                <>
                  <div aria-hidden="true" className="hidden aspect-[4/3] items-center justify-center rounded-[16px] bg-[#f6f6f7] text-[#8a958f] lg:flex">
                    <svg width="88" height="88" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7 12h10" /></svg>
                  </div>
                  <button type="button" onClick={() => void startCamera()} className={big}>Scan with camera</button>
                </>
              )}
              <form onSubmit={typed} className="flex gap-2">
                <input aria-label="Ticket code" placeholder="Or type the code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoCorrect="off" spellCheck={false} required className={`${field} font-mono`} />
                <button type="submit" className="shrink-0 rounded-[12px] border border-[#c9d0cc] px-5 font-bold">Check</button>
              </form>
            </div>

            {log.length > 1 && (
              <div className={`${panel} lg:col-start-2 lg:row-start-2`}>
                <h2 className="m-0 mb-2 text-sm font-extrabold">Earlier</h2>
                <ul className="m-0 grid list-none gap-2 p-0 text-[13px]">
                  {log.slice(1).map((l, i) => (
                    <li key={`${l.at}${i}`} className="flex justify-between gap-3 border-t border-[#e8ece9] pt-2">
                      <span><b style={{ color: l.good ? "#0a7a55" : "#b3261e" }}>{l.title}</b> {l.name ?? ""}</span>
                      <span className="shrink-0 text-[#5d6b64]">{clock(l.at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
