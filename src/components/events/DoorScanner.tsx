"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DoorClosed, fetchDoorStatus, randomId, sendScan, undoScan, type DoorResult, type DoorStatus } from "@/lib/door";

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

  const box = "mx-auto grid min-h-dvh w-full max-w-md content-start gap-4 bg-white px-4 py-5 text-[#14201b]";
  const field = "h-13 w-full rounded-[12px] border border-[#c9d0cc] bg-white px-4 py-3 text-[16px]";
  const big = "h-14 rounded-full bg-[#0a7a55] text-[16px] font-extrabold text-white disabled:opacity-50";

  if (token === null) return <main className={box}><p>Opening…</p></main>;
  if (!token || closed) return <main className={box}><h1 className="m-0 text-2xl font-extrabold">Door check-in</h1><p className="m-0">{closed || "Open this page with the door link the organiser sent you."}</p></main>;

  if (!gate) {
    return (
      <main className={box}>
        <h1 className="m-0 text-2xl font-extrabold">Name this phone</h1>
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
          <input aria-label="Name of this phone" required minLength={2} maxLength={40} placeholder="Gate 1, or your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
          <button type="submit" className={big}>Start</button>
        </form>
      </main>
    );
  }

  return (
    <main className={box}>
      <header className="grid gap-1">
        <h1 className="m-0 text-xl font-extrabold">{data?.event.title ?? "Door check-in"}</h1>
        <p className="m-0 text-[13px] text-[#5d6b64]">{gate.replace(/ \([a-f0-9]{4}\)$/, "")} · <span className="font-bold" style={{ color: online ? "#0a7a55" : "#b3261e" }}>{online ? "Online" : "No network"}</span></p>
        {data && <p className="m-0 text-lg font-extrabold">{data.in} of {data.total} in</p>}
      </header>
      {!online && <p role="alert" className="m-0 rounded-[12px] border-2 border-[#b3261e] p-3 text-sm font-bold text-[#b3261e]">No network. Nobody can be approved until it is back.</p>}
      {error && <p role="alert" className="m-0 text-sm font-bold text-[#b3261e]">{error}</p>}
      {shown && (
        <section role="status" className="grid gap-1 rounded-[16px] p-5 text-center text-white" style={{ background: shown.good ? "#0a7a55" : "#b3261e" }}>
          <p className="m-0 text-3xl font-extrabold">{shown.title}</p>
          {shown.name && <p className="m-0 text-xl font-bold">{shown.name}</p>}
          {shown.seat && <p className="m-0 text-2xl font-extrabold">{shown.seat}</p>}
          {shown.detail && <p className="m-0 text-sm">{shown.detail}</p>}
          {shown.retry && <button type="button" onClick={() => void admit(shown.retry!, Boolean(shown.override))} className="mt-2 h-12 rounded-full bg-white text-[16px] font-extrabold text-[#b3261e]">Try again</button>}
          {shown.override && !shown.retry && <button type="button" onClick={() => void admit(shown.override!, true)} className="mt-2 h-12 rounded-full bg-white text-[16px] font-extrabold text-[#b3261e]">I checked their ID, let in</button>}
          {shown.undo && <button type="button" onClick={() => void wrongPerson(shown.undo!)} className="mt-2 h-12 rounded-full border-2 border-white text-[15px] font-extrabold text-white">Wrong ID, don’t let in</button>}
        </section>
      )}
      {checking && <p role="status" className="m-0 rounded-[16px] border border-[#c9d0cc] p-5 text-center text-xl font-extrabold">Checking…</p>}
      {!data ? (
        <p className="m-0 text-[#5d6b64]">Connecting…</p>
      ) : (
        <>
          {camera ? (
            <div className="grid gap-2">
              <video ref={video} muted playsInline className="aspect-square w-full rounded-[16px] bg-black object-cover" />
              <button type="button" onClick={stopCamera} className="text-sm font-bold underline">Turn camera off</button>
            </div>
          ) : (
            <button type="button" onClick={() => void startCamera()} className={big}>Scan with camera</button>
          )}
          <form onSubmit={typed} className="flex gap-2">
            <input aria-label="Ticket code" placeholder="Or type the code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoCorrect="off" spellCheck={false} required className={`${field} font-mono`} />
            <button type="submit" className="shrink-0 rounded-[12px] border border-[#c9d0cc] px-5 font-bold">Check</button>
          </form>
        </>
      )}
      {log.length > 1 && (
        <ul className="m-0 grid list-none gap-1 p-0 text-[13px]">
          {log.slice(1).map((l, i) => (
            <li key={`${l.at}${i}`} className="flex justify-between gap-3 border-t border-[#e8ece9] pt-1">
              <span><b style={{ color: l.good ? "#0a7a55" : "#b3261e" }}>{l.title}</b> {l.name ?? ""}</span>
              <span className="shrink-0 text-[#5d6b64]">{clock(l.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
