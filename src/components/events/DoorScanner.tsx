"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DoorClosed, fetchDoorList, fingerprint, forget, keep, randomId, recall, sendScans, type DoorEvent, type DoorResult, type DoorScan, type DoorTicket } from "@/lib/door";

type Saved = { event: DoorEvent; salt: string; since: string; tickets: Record<string, DoorTicket> };
type Shown = { good: boolean; title: string; name: string | null; detail: string };

const clock = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

/** The entrance: scan with the camera or type a code. Works from the phone's own list when the network is gone. */
export function DoorScanner() {
  const [token, setToken] = useState<string | null>(null);
  const [gate, setGate] = useState("");
  const [name, setName] = useState("");
  const [data, setData] = useState<Saved | null>(null);
  const [queue, setQueue] = useState<DoorScan[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [log, setLog] = useState<(Shown & { at: string })[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [online, setOnline] = useState(true);
  const [closed, setClosed] = useState("");
  const [error, setError] = useState("");
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState("");
  const [, setVersion] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const saved = useRef<Saved | null>(null);
  const waiting = useRef<DoorScan[]>([]);
  const syncing = useRef(false);
  const busy = useRef(false);
  // After one failed send, scans are decided on the phone at once, so the queue at the gate keeps moving.
  const reachable = useRef(true);

  const remember = useCallback((next: Saved) => {
    saved.current = next;
    setData(next);
    setVersion((v) => v + 1);
  }, []);
  const hold = useCallback((scans: DoorScan[], forToken: string) => {
    waiting.current = scans;
    setQueue(scans);
    void keep(`queue:${forToken}`, scans);
  }, []);

  const shut = useCallback((forToken: string, message: string) => {
    // Guest names don't stay on a phone whose link has ended.
    void forget(`list:${forToken}`);
    void forget(`queue:${forToken}`);
    saved.current = null;
    setData(null);
    setClosed(message);
  }, []);

  const sync = useCallback(async () => {
    if (!token || !gate || syncing.current) return;
    syncing.current = true;
    try {
      while (waiting.current.length) {
        const batch = waiting.current.slice(0, 200);
        const results = await sendScans(token, gate, batch, 20_000);
        hold(waiting.current.filter((s) => !batch.some((b) => b.ref === s.ref)), token);
        const bad = results.filter((r) => r.result !== "in").map((r) => `${r.name ?? r.code}: ${r.result === "used" ? `was also let in by ${r.gate ?? "another phone"}` : r.result === "refunded" ? "had been refunded" : "is not on the list"}`);
        if (bad.length) setProblems((p) => [...bad, ...p]);
      }
      const before = saved.current;
      const list = await fetchDoorList(token, before?.since ?? null);
      const tickets = { ...(saved.current?.tickets ?? {}) };
      for (const t of list.tickets) {
        const mine = tickets[t.h];
        // A scan still waiting to be sent must not be undone by an older answer.
        tickets[t.h] = mine?.in && !t.in && !t.x && waiting.current.length ? { ...t, in: mine.in, g: mine.g } : t;
      }
      const next = { event: list.event, salt: list.salt, since: list.now, tickets };
      if (before && !list.tickets.length) saved.current = next;
      else {
        remember(next);
        void keep(`list:${token}`, next);
      }
      reachable.current = true;
      setOnline(true);
      setError("");
    } catch (e) {
      if (e instanceof DoorClosed) shut(token, e.message);
      else {
        reachable.current = false;
        setOnline(false);
        if (!saved.current) setError("We couldn't get the guest list. Check the network; we'll keep trying.");
      }
    } finally {
      syncing.current = false;
    }
  }, [token, gate, hold, remember, shut]);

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
    if (!token) return;
    let live = true;
    void (async () => {
      const [list, scans] = await Promise.all([recall<Saved>(`list:${token}`), recall<DoorScan[]>(`queue:${token}`)]);
      if (!live) return;
      waiting.current = scans ?? [];
      setQueue(waiting.current);
      if (list) remember(list);
    })();
    return () => {
      live = false;
    };
  }, [token, remember]);

  useEffect(() => {
    if (!token || !gate) return;
    const soon = window.setTimeout(() => void sync(), 200);
    const every = window.setInterval(() => void sync(), 8000);
    const back = () => void sync();
    const gone = () => {
      reachable.current = false;
      setOnline(false);
    };
    window.addEventListener("online", back);
    window.addEventListener("offline", gone);
    return () => {
      window.clearTimeout(soon);
      window.clearInterval(every);
      window.removeEventListener("online", back);
      window.removeEventListener("offline", gone);
    };
  }, [token, gate, sync]);

  // Keep this page and its files on the phone, so it still opens without a network.
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("caches" in window)) return;
    void navigator.serviceWorker.register("/door-sw.js", { scope: "/door" }).catch(() => undefined);
    const timer = window.setTimeout(() => {
      const files = performance.getEntriesByType("resource").map((e) => e.name).filter((n) => n.includes("/_next/static/"));
      void caches.open("rz-door-v1").then((cache) => Promise.allSettled(["/door", ...files].map((file) => cache.add(file))));
    }, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  const show = useCallback((result: Shown) => {
    setShown(result);
    setLog((l) => [{ ...result, at: new Date().toISOString() }, ...l].slice(0, 8));
    navigator.vibrate?.(result.good ? 80 : [150, 80, 150]);
  }, []);

  const fromServer = useCallback((r: DoorResult): Shown => {
    const detail = [r.ticket, r.result === "used" && r.at ? `Let in ${clock(r.at)}${r.gate ? ` by ${r.gate}` : ""}` : null].filter(Boolean).join(" · ");
    const title = { in: "Let in", used: "Already used", refunded: "Refunded. Do not let in", unknown: "Not a ticket for this event" }[r.result];
    return { good: r.result === "in", title, name: r.name, detail };
  }, []);

  const admit = useCallback(async (raw: string) => {
    const list = saved.current;
    if (!token || !list || busy.current) return;
    busy.current = true;
    try {
      const linked = raw.match(/[?&]t=([A-Za-z0-9]{10})(?![A-Za-z0-9])/)?.[1];
      const found = (linked ?? raw.replace(/[\s-]/g, "")).toUpperCase();
      const slug = raw.match(/\/e\/([a-z0-9-]+)/)?.[1];
      if (!/^[A-Z0-9]{10}$/.test(found)) return show({ good: false, title: "Not a ticket", name: null, detail: "This is not a Rezlify ticket code." });
      if (slug && slug !== list.event.slug) return show({ good: false, title: "Ticket for another event", name: null, detail: "" });

      const mark = await fingerprint(list.salt, found);
      const ticket = list.tickets[mark];
      const scan = { code: found, at: new Date().toISOString(), ref: randomId() };
      const used = (in_: string, g: string) => {
        const next = { ...list, tickets: { ...list.tickets, [mark]: { ...(list.tickets[mark] ?? { h: mark, n: null, t: null, x: false }), in: in_, g } } };
        remember(next);
        void keep(`list:${token}`, next);
      };

      if (navigator.onLine && reachable.current) {
        try {
          const [result] = await sendScans(token, gate, [scan], 3500);
          if (result.at && (result.result === "in" || result.result === "used")) used(result.at, result.gate ?? gate);
          setOnline(true);
          return show(fromServer(result));
        } catch (e) {
          if (e instanceof DoorClosed) return shut(token, e.message);
          reachable.current = false;
          setOnline(false);
        }
      }

      if (!ticket) return show({ good: false, title: "Not on this phone's list", name: null, detail: "If it was bought recently, get online and scan again." });
      if (ticket.x) return show({ good: false, title: "Refunded. Do not let in", name: ticket.n, detail: ticket.t ?? "" });
      if (ticket.in) return show({ good: false, title: "Already used", name: ticket.n, detail: `Let in ${clock(ticket.in)}${ticket.g ? ` by ${ticket.g}` : ""}` });
      used(scan.at, gate);
      hold([...waiting.current, scan], token);
      show({ good: true, title: "Let in", name: ticket.n, detail: [ticket.t, "Saved on this phone until the network is back"].filter(Boolean).join(" · ") });
    } finally {
      busy.current = false;
    }
  }, [token, gate, show, fromServer, remember, hold, shut]);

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
      const fresh = found !== last.text || Date.now() - last.seen > 3000;
      last = { text: found, seen: Date.now() };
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

  const all = data ? Object.values(data.tickets).filter((t) => !t.x) : [];
  const inside = all.filter((t) => t.in).length;

  return (
    <main className={box}>
      <header className="grid gap-1">
        <h1 className="m-0 text-xl font-extrabold">{data?.event.title ?? "Door check-in"}</h1>
        <p className="m-0 text-[13px] text-[#5d6b64]">{gate.replace(/ \([a-f0-9]{4}\)$/, "")} · <span className="font-bold" style={{ color: online ? "#0a7a55" : "#b3261e" }}>{online ? "Online" : "No network"}</span>{queue.length ? ` · ${queue.length} to send` : ""}</p>
        {data && <p className="m-0 text-lg font-extrabold">{inside} of {all.length} in</p>}
      </header>
      {error && <p role="alert" className="m-0 text-sm font-bold text-[#b3261e]">{error}</p>}
      {shown && (
        <section role="status" className="grid gap-1 rounded-[16px] p-5 text-center text-white" style={{ background: shown.good ? "#0a7a55" : "#b3261e" }}>
          <p className="m-0 text-3xl font-extrabold">{shown.title}</p>
          {shown.name && <p className="m-0 text-xl font-bold">{shown.name}</p>}
          {shown.detail && <p className="m-0 text-sm">{shown.detail}</p>}
        </section>
      )}
      {!data ? (
        <p className="m-0 text-[#5d6b64]">Getting the guest list…</p>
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
      {problems.length > 0 && (
        <section className="grid gap-1 rounded-[12px] border border-[#b3261e] p-3 text-sm">
          <p className="m-0 font-extrabold text-[#b3261e]">Check these with the organiser</p>
          {problems.map((p, i) => <p key={i} className="m-0">{p}</p>)}
        </section>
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
