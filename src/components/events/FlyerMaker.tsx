"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { EventView } from "@/lib/events";
import { DEFAULT_CONFIG, drawFlyer, loadImage, type Crop } from "@/lib/flyer";
import { paint } from "./EventDesigns";
import { TopBar } from "./TopBar";

/** Guests add their photo and name, then save or share their flyer. No app, no sign-up. */
export function FlyerMaker({ event }: { event: EventView }) {
  const p = paint(event);
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [art, setArt] = useState<HTMLImageElement | null>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, dx: 0, dy: 0 });
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [contact, setContact] = useState("");
  // Someone who registered on this phone is on the guest list already, so isn't asked again.
  const [registered, setRegistered] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const artUrl = event.flyer?.artUrl ?? null;
  const config = event.flyer?.config ?? DEFAULT_CONFIG;
  const waiting = Boolean(artUrl) && !art;

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => {
      try {
        setName((n) => n || (window.localStorage.getItem(`rz-name-${event.slug}`) ?? ""));
        setRegistered(window.localStorage.getItem(`rz-ticket-${event.slug}`) !== null);
      } catch {}
    }, 0);
    // The artwork comes from our own address, so the finished picture can be saved.
    if (artUrl) loadImage(`/api/events/${event.slug}/flyer-art`).then((i) => live && setArt(i)).catch((e) => live && setError(e.message));
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [event.slug, artUrl]);

  useEffect(() => {
    if (!canvas.current || waiting) return;
    let live = true;
    const draw = () => live && canvas.current && drawFlyer(canvas.current, { event, art, config, photo, crop, name });
    draw();
    void document.fonts.ready.then(draw);
    return () => {
      live = false;
    };
  }, [event, art, config, photo, crop, name, waiting]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    const url = URL.createObjectURL(file);
    try {
      setPhoto(await loadImage(url));
      setCrop({ zoom: 1, dx: 0, dy: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "That picture could not be opened.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function move(e: PointerEvent) {
    if (!drag.current || !canvas.current) return;
    const size = canvas.current.getBoundingClientRect().width * 0.3;
    const dx = (e.clientX - drag.current.x) / size;
    const dy = (e.clientY - drag.current.y) / size;
    drag.current = { x: e.clientX, y: e.clientY };
    setCrop((c) => ({ ...c, dx: Math.max(-1, Math.min(1, c.dx + dx)), dy: Math.max(-1, Math.min(1, c.dy + dy)) }));
  }

  async function finish(how: "save" | "share") {
    if (!canvas.current) return;
    setError("");
    const blob = await new Promise<Blob | null>((done) => canvas.current!.toBlob(done, "image/jpeg", 0.92));
    if (!blob) return setError("We couldn't make the picture. Take a screenshot instead.");
    const file = new File([blob], `${event.slug}-flyer.jpg`, { type: "image/jpeg" });
    try {
      if (how === "share" && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: event.title });
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      }
      void fetch(`/api/events/${event.slug}/flyer-made`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), contact: contact.trim(), registered }) }).catch(() => undefined);
    } catch {
      // Closing the share sheet is not a fault.
    }
  }

  const ready = Boolean(photo) && name.trim().length > 1 && !waiting;
  const button = "h-14 rounded-full text-[16px] font-extrabold disabled:opacity-40";

  return (
    <div className="min-h-dvh px-3 py-4" style={{ background: p.page, color: p.ink, colorScheme: p.dark ? "dark" : "light" }}>
      <TopBar
        event={event}
        p={p}
        width="max-w-md"
        path={`/e/${event.slug}/flyer`}
        home={event.kind === "flyer" ? undefined : `/e/${event.slug}`}
        action={event.kind === "flyer" ? null : registered ? (event.kind === "event" ? "My ticket" : null) : event.closedReason ? null : event.kind === "event" && event.tickets.length ? "Get ticket" : "Register"}
        onAction={() => router.push(`/e/${event.slug}`)}
      />
      <main className="mx-auto grid max-w-md gap-4">
        <h1 className="m-0 text-[30px] font-extrabold leading-tight tracking-tight">Tell people you&apos;ll be there</h1>
        <canvas
          ref={canvas}
          role="img"
          aria-label="Your flyer"
          className="block w-full touch-none select-none"
          style={{ borderRadius: p.radius, cursor: photo ? "grab" : "default", touchAction: photo ? "none" : "auto" }}
          onPointerDown={(e) => { if (photo) { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
        <label className="flex h-14 cursor-pointer items-center justify-center rounded-full border-2 text-[16px] font-extrabold" style={{ borderColor: p.ink }}>
          {photo ? "Change photo" : "Add my photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {photo && <button type="button" onClick={() => { setPhoto(null); setCrop({ zoom: 1, dx: 0, dy: 0 }); }} className="text-sm font-bold underline">Remove photo</button>}
        {photo && (
          <label className="grid gap-1 text-sm font-bold">
            Zoom (drag the photo to move it)
            <input type="range" min={1} max={3} step={0.01} value={crop.zoom} onChange={(e) => setCrop({ ...crop, zoom: Number(e.target.value) })} />
          </label>
        )}
        <label className="grid gap-1.5 text-sm font-bold">
          Your name
          <input value={name} maxLength={40} autoComplete="name" onChange={(e) => setName(e.target.value)} className="rounded-[14px] border bg-transparent px-4 py-3.5 text-[16px]" style={{ borderColor: p.line, color: p.ink }} />
        </label>
        {!registered && (
          <label className="grid gap-1.5 text-sm font-bold">
            Phone number or email (optional)
            <input value={contact} maxLength={160} onChange={(e) => setContact(e.target.value)} className="rounded-[14px] border bg-transparent px-4 py-3.5 text-[16px]" style={{ borderColor: p.line, color: p.ink }} />
            <span className="text-[13px] font-normal" style={{ color: p.soft }}>So the organiser can reach you.</span>
          </label>
        )}
        {error && <p role="alert" className="m-0 text-sm font-bold">{error}</p>}
        <button type="button" disabled={!ready} onClick={() => void finish("share")} className={button} style={{ background: p.accent, color: p.onAccent }}>Share my flyer</button>
        <button type="button" disabled={!ready} onClick={() => void finish("save")} className={button} style={{ background: p.card, color: p.ink }}>Save to my phone</button>
        <p className="m-0 pb-4 text-center text-[12px]" style={{ color: p.soft }}>Your photo stays on your phone. It is not uploaded.{!registered && " Your name and what you type above go to the organiser when you save or share."}</p>
      </main>
    </div>
  );
}
