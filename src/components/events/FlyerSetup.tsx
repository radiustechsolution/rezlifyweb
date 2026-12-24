"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { eventLink, removeFlyerArt, saveEvent, uploadFlyerArt, type OwnerEvent } from "@/lib/events";
import { DEFAULT_CONFIG, drawFlyer, loadImage, photoBox, type FlyerConfig, type Shape } from "@/lib/flyer";
import { cn } from "@/lib/utils";
import { FlyerGuests } from "./FlyerGuests";
import { FlyerMark } from "./FlyerMark";
import { btn, card, input, primary, problem } from "./ui";

type Grab = { what: "photo" | "photoSize" | "name" | "nameSize"; x: number; y: number; from: FlyerConfig };
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** The organiser switches the flyer on, uploads artwork, and drags the photo and name into place. */
export function FlyerSetup({ event, onChanged }: { event: OwnerEvent; onChanged: (message: string) => Promise<void> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [config, setConfig] = useState<FlyerConfig>(event.flyer?.config ?? DEFAULT_CONFIG);
  const [art, setArt] = useState<HTMLImageElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const grab = useRef<Grab | null>(null);
  const artUrl = event.flyer?.artUrl ?? null;

  useEffect(() => {
    let live = true;
    // Only shown here, never saved from here, so the picture can come straight from storage.
    if (artUrl) loadImage(artUrl).then((i) => live && setArt(i)).catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [artUrl]);

  const shownArt = artUrl ? art : null;

  useEffect(() => {
    if (!canvas.current || (artUrl && !shownArt)) return;
    drawFlyer(canvas.current, { event, art: shownArt, config, photo: null, crop: { zoom: 1, dx: 0, dy: 0 }, name: "Ada Bello" });
  }, [event, shownArt, artUrl, config]);

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError("");
    try {
      await work();
      await onChanged(done);
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  function start(what: Grab["what"]) {
    return (e: PointerEvent<HTMLElement>) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      grab.current = { what, x: e.clientX, y: e.clientY, from: config };
    };
  }

  function move(e: PointerEvent) {
    const g = grab.current;
    const box = canvas.current?.getBoundingClientRect();
    if (!g || !box) return;
    const dx = (e.clientX - g.x) / box.width;
    const dy = (e.clientY - g.y) / box.height;
    const { photo, name } = g.from;
    if (g.what === "photo") setConfig({ ...g.from, photo: { ...photo, x: clamp(photo.x + dx, 0, 0.95), y: clamp(photo.y + dy, 0, 0.95) } });
    if (g.what === "photoSize") setConfig({ ...g.from, photo: { ...photo, w: clamp(photo.w + dx, 0.08, 1) } });
    if (g.what === "name") setConfig({ ...g.from, name: { ...name, x: clamp(name.x + dx, 0, 0.95), y: clamp(name.y + dy, 0, 0.97) } });
    if (g.what === "nameSize") setConfig({ ...g.from, name: { ...name, w: clamp(name.w + dx, 0.1, 1), h: clamp(name.h + dy, 0.02, 0.5) } });
  }

  const W = shownArt?.naturalWidth ?? 1080;
  const H = shownArt?.naturalHeight ?? 1350;
  const ph = photoBox(config, W, H);
  const pc = (v: number, of: number) => `${(v / of) * 100}%`;
  const handle = "absolute -bottom-3 -right-3 size-6 rounded-full border-2 border-white bg-brand-500";
  const boxClass = "absolute cursor-move touch-none border-2 border-dashed border-brand-500";

  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-5 [&_*]:min-w-0 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <section className={cn(card, "grid gap-3 lg:col-span-2")}>
        <h2 className="m-0 text-[15px] font-extrabold">Your flyer design</h2>
        <p className="m-0 text-[13px] text-muted">Upload your own artwork so the flyer looks like your event. Leave room on it for a photo and a name.</p>
        <label className={cn("flex min-h-40 cursor-pointer items-center justify-center overflow-hidden rounded-[12px] border-2 border-dashed border-line-strong p-3 text-center text-sm font-bold focus-within:border-brand-500", busy && "opacity-50")}>
          {artUrl ? (
            <img src={artUrl} alt="Your flyer artwork" className="max-h-56 w-auto max-w-full object-contain" />
          ) : (
            <span className="grid justify-items-center gap-1">
              <span className="text-[15px]">+ Add your own design</span>
              <span className="text-[12px] font-normal text-muted">JPG or PNG. Best: 1080 × 1350</span>
            </span>
          )}
          <input type="file" className="sr-only" aria-label="Upload artwork" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) void run(() => uploadFlyerArt(event.id, file), "Artwork added. Now place the photo and name."); e.target.value = ""; }} />
        </label>
        <span className="text-[12px] text-muted">{artUrl ? "Tap the picture to change it. Then drag the boxes below to place the photo and name." : "No design yet? Guests get our ready-made flyer, shown below."}</span>
        {artUrl && <button type="button" className={cn(btn, "justify-self-start")} disabled={busy} onClick={() => void run(() => removeFlyerArt(event.id), "Back to the ready-made flyer.")}>Remove</button>}
        {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
      </section>

      <div className="relative" onPointerMove={move} onPointerUp={() => (grab.current = null)} onPointerCancel={() => (grab.current = null)}>
        <canvas ref={canvas} role="img" aria-label="Flyer preview" className="block w-full rounded-[12px] border border-line" />
        {shownArt && (
          <>
            <div className={boxClass} style={{ left: pc(ph.x, W), top: pc(ph.y, H), width: pc(ph.w, W), height: pc(ph.h, H) }} onPointerDown={start("photo")} title="Drag to move the photo">
              <span className={handle} onPointerDown={start("photoSize")} title="Drag to resize" />
            </div>
            <div className={boxClass} style={{ left: `${config.name.x * 100}%`, top: `${config.name.y * 100}%`, width: `${config.name.w * 100}%`, height: `${config.name.h * 100}%` }} onPointerDown={start("name")} title="Drag to move the name">
              <span className={handle} onPointerDown={start("nameSize")} title="Drag to resize" />
            </div>
          </>
        )}
      </div>

      <div className="grid gap-4">
        <section className={cn(card, "grid gap-3")}>
          <h2 className="m-0 text-[15px] font-extrabold">&quot;I will be attending&quot; flyer</h2>
          <p className="m-0 text-[13px] text-muted">Guests add their photo and name, then share it. {event.flyersMade} saved or shared so far.</p>
          {event.kind !== "flyer" && <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={event.flyerOn} disabled={busy} onChange={(e) => void run(() => saveEvent(event.id, { flyer_on: e.target.checked }), e.target.checked ? "The flyer is on." : "The flyer is off.")} />
            Let guests make a flyer
          </label>}
          {event.kind === "event" && event.flyerOn && <label className="grid gap-1.5 text-[13px] font-bold">When do guests see it?
            <select className={input} disabled={busy} value={event.flyerWhen ?? "after"} onChange={(e) => void run(() => saveEvent(event.id, { flyer_when: e.target.value }), "Saved.")}>
              <option value="after">After they register</option>
              <option value="both">On the event page too, before they register</option>
            </select>
          </label>}
          {event.flyerOn && event.status === "draft" && <p className="m-0 text-[13px] font-bold">{event.kind === "flyer" ? "Publish to get your link." : "Publish the event to share the flyer link."}</p>}
          {event.flyerOn && event.status !== "draft" && <a className={cn(btn, "justify-self-start")} href={`${eventLink(event.slug)}/flyer`} target="_blank" rel="noopener">Open the flyer page</a>}
        </section>

        <FlyerMark event={event} onChanged={onChanged} />

        <FlyerGuests event={event} />

        {shownArt && (
          <section className={cn(card, "grid gap-3")}>
            <p className="m-0 text-[13px] text-muted">Drag the dashed boxes on the artwork. Pull the green dot to resize.</p>
            <label className="grid gap-1.5 text-[13px] font-bold">Photo shape
              <select className={input} value={config.photo.shape} onChange={(e) => setConfig({ ...config, photo: { ...config.photo, shape: e.target.value as Shape } })}>
                <option value="circle">Circle</option><option value="rounded">Rounded</option><option value="square">Square</option><option value="portrait">Tall</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-[13px] font-bold">Name colour<input type="color" value={config.name.color} onChange={(e) => setConfig({ ...config, name: { ...config.name, color: e.target.value } })} className="size-10 cursor-pointer border-0 bg-transparent p-0" /></label>
            <label className="grid gap-1.5 text-[13px] font-bold">Name position in its box
              <select className={input} value={config.name.align} onChange={(e) => setConfig({ ...config, name: { ...config.name, align: e.target.value as "left" | "center" | "right" } })}>
                <option value="left">Left</option><option value="center">Middle</option><option value="right">Right</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-[13px] font-bold"><input type="checkbox" checked={Boolean(config.name.caps)} onChange={(e) => setConfig({ ...config, name: { ...config.name, caps: e.target.checked } })} />Capital letters</label>
            <button type="button" className={primary} disabled={busy} onClick={() => void run(() => saveEvent(event.id, { flyer_config: config, flyer_on: true }), "Flyer saved.")}>Save places</button>
          </section>
        )}
      </div>
    </div>
  );
}
