"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Placed } from "@/lib/book-cover";

const small = "inline-flex h-9 items-center justify-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
const CHECKER = "repeating-conic-gradient(#d9d9d9 0% 25%, #f4f4f4 0% 50%) 0 0 / 18px 18px";

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, bad) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => bad(new Error("The photo could not be opened."));
    i.src = src;
  });

/**
 * Touch-up for a cut-out: paint away bits of background that were left, or paint back parts of the person that were lost.
 * Works on the cut-out at its own size and gives back a new picture when the person presses Done.
 */
export function CutoutEditor({ photo, onDone, onClose }: { photo: Placed; onDone: (src: string) => void; onClose: () => void }) {
  const shown = useRef<HTMLCanvasElement>(null);
  const work = useRef<HTMLCanvasElement | null>(null);
  const orig = useRef<HTMLCanvasElement | null>(null);
  const first = useRef<ImageData | null>(null);
  const undo = useRef<ImageData[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<"erase" | "restore">("erase");
  const [size, setSize] = useState(26);
  const [ready, setReady] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      if (!photo.alt || !photo.box) throw new Error("This photo can't be touched up.");
      const [cutImg, fullImg] = await Promise.all([load(photo.src), load(photo.alt.src)]);
      if (!live) return;
      const [bx, by, bw, bh] = photo.box;
      const w = document.createElement("canvas");
      w.width = cutImg.naturalWidth;
      w.height = cutImg.naturalHeight;
      const wctx = w.getContext("2d", { willReadFrequently: true });
      const o = document.createElement("canvas");
      o.width = w.width;
      o.height = w.height;
      const octx = o.getContext("2d");
      if (!wctx || !octx) throw new Error("This browser can't prepare pictures.");
      wctx.drawImage(cutImg, 0, 0);
      octx.drawImage(fullImg, bx, by, bw, bh, 0, 0, w.width, w.height);
      work.current = w;
      orig.current = o;
      first.current = wctx.getImageData(0, 0, w.width, w.height);
      const s = shown.current;
      if (s) {
        s.width = w.width;
        s.height = w.height;
        s.getContext("2d")?.drawImage(w, 0, 0);
      }
      setReady(true);
    })().catch((e) => live && setError(e instanceof Error ? e.message : "The photo could not be opened."));
    return () => {
      live = false;
    };
  }, [photo]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const redraw = () => {
    const s = shown.current;
    const w = work.current;
    if (!s || !w) return;
    const ctx = s.getContext("2d");
    ctx?.clearRect(0, 0, s.width, s.height);
    ctx?.drawImage(w, 0, 0);
  };

  function stamp(x: number, y: number, r: number) {
    const w = work.current;
    const o = orig.current;
    const ctx = w?.getContext("2d");
    if (!w || !o || !ctx) return;
    const g = (c: CanvasRenderingContext2D, cx: number, cy: number) => {
      const grad = c.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      return grad;
    };
    if (tool === "erase") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g(ctx, x, y);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const d = Math.ceil(r * 2);
      const t = document.createElement("canvas");
      t.width = d;
      t.height = d;
      const tctx = t.getContext("2d");
      if (!tctx) return;
      tctx.drawImage(o, x - r, y - r, d, d, 0, 0, d, d);
      tctx.globalCompositeOperation = "destination-in";
      tctx.fillStyle = g(tctx, r, r);
      tctx.fillRect(0, 0, d, d);
      ctx.drawImage(t, x - r, y - r);
    }
  }

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = shown.current;
    if (!s) return null;
    const rect = s.getBoundingClientRect();
    const k = s.width / rect.width;
    return { x: (e.clientX - rect.left) * k, y: (e.clientY - rect.top) * k, r: size * k };
  };

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = point(e);
    const w = work.current;
    const ctx = w?.getContext("2d");
    if (!p || !w || !ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    undo.current.push(ctx.getImageData(0, 0, w.width, w.height));
    if (undo.current.length > 6) undo.current.shift();
    setCanUndo(true);
    last.current = { x: p.x, y: p.y };
    stamp(p.x, p.y, p.r);
    redraw();
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!last.current) return;
    const p = point(e);
    if (!p) return;
    const dx = p.x - last.current.x;
    const dy = p.y - last.current.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(2, p.r / 3)));
    for (let i = 1; i <= steps; i++) stamp(last.current.x + (dx * i) / steps, last.current.y + (dy * i) / steps, p.r);
    last.current = { x: p.x, y: p.y };
    redraw();
  }

  const up = () => {
    last.current = null;
  };

  function back() {
    const snap = undo.current.pop();
    const w = work.current;
    if (snap && w) {
      w.getContext("2d")?.putImageData(snap, 0, 0);
      redraw();
    }
    setCanUndo(undo.current.length > 0);
  }

  function reset() {
    const w = work.current;
    if (!w || !first.current) return;
    const ctx = w.getContext("2d");
    if (!ctx) return;
    undo.current.push(ctx.getImageData(0, 0, w.width, w.height));
    ctx.putImageData(first.current, 0, 0);
    redraw();
    setCanUndo(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Touch up the cut-out">
      <div className="flex max-h-full w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-[18px] border border-line bg-card p-4 text-ink shadow-lift">
        <div>
          <h2 className="m-0 text-[16px] font-extrabold">Touch up your cut-out</h2>
          <p className="m-0 text-[12px] text-muted">Rub over leftover background to remove it, or over a lost part of you to bring it back.</p>
        </div>
        {error ? (
          <p role="alert" className="m-0 text-sm text-red-600">{error}</p>
        ) : (
          <div className="mx-auto w-full overflow-hidden rounded-[10px] border border-line-strong" style={{ background: CHECKER, maxWidth: 420 }}>
            <canvas ref={shown} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={cn("block h-auto w-full touch-none", ready ? "cursor-crosshair" : "opacity-0")} aria-label="The cut-out. Rub to change it." />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Brush">
          <button type="button" role="radio" aria-checked={tool === "erase"} onClick={() => setTool("erase")} className={cn(small, tool === "erase" && "border-brand-500 bg-brand-500/10")}>Remove</button>
          <button type="button" role="radio" aria-checked={tool === "restore"} onClick={() => setTool("restore")} className={cn(small, tool === "restore" && "border-brand-500 bg-brand-500/10")}>Bring back</button>
          <label className="ml-auto flex items-center gap-2 text-[13px] text-muted">
            Brush size
            <input type="range" min={6} max={70} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Brush size" className="w-28 accent-brand-500" />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={small} disabled={!canUndo} onClick={back}>Undo</button>
          <button type="button" className={small} disabled={!ready} onClick={reset}>Start over</button>
          <span className="ml-auto flex gap-2">
            <button type="button" className={small} onClick={onClose}>Cancel</button>
            <button type="button" className="inline-flex h-9 items-center justify-center rounded-[10px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-[13px] font-bold text-white hover:opacity-90 disabled:opacity-50" disabled={!ready} onClick={() => work.current && onDone(work.current.toDataURL("image/png"))}>Done</button>
          </span>
        </div>
      </div>
    </div>
  );
}
