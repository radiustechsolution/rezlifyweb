"use client";

import { useEffect, useRef, useState } from "react";

export type Frame = { title: string; category: string; src: string };

/** Shapes the photos take after the feature, so it reads like a mix of portrait and landscape frames. */
const SHAPES = ["r45", "r1", "r34", "r43", "r1", "r45", "r43", "r34"];
const pad = (n: number) => String(n + 1).padStart(2, "0");

function Lightbox({ frames, at, onClose, onGo, onPick }: { frames: Frame[]; at: number; onClose: () => void; onGo: (d: number) => void; onPick: (i: number) => void }) {
  const touch = useRef(0);
  const f = frames[at];

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onGo(1);
      if (e.key === "ArrowLeft") onGo(-1);
    };
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
  }, [onClose, onGo]);

  if (!f) return null;
  return (
    <div
      className="ln-lb ln-ui"
      role="dialog"
      aria-modal="true"
      aria-label={f.title || "Photo"}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) onGo(dx < 0 ? 1 : -1);
      }}
    >
      <div className="ln-lb-bg" style={{ backgroundImage: `url("${f.src}")` }} aria-hidden="true" />
      <div className="flex items-center justify-between px-4 py-4 md:px-7">
        <span className="ln-lb-btn ln-cap h-11 rounded-full px-4">{pad(at)} / {String(frames.length).padStart(2, "0")}</span>
        <button type="button" onClick={onClose} aria-label="Close" className="ln-lb-btn size-11 text-xl">✕</button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 md:px-24">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={at} className="ln-lb-img" src={f.src} alt={f.title} />
        {frames.length > 1 && (
          <>
            <button type="button" onClick={() => onGo(-1)} aria-label="Previous photo" className="ln-lb-btn absolute left-2 top-1/2 size-12 -translate-y-1/2 text-xl md:left-6">←</button>
            <button type="button" onClick={() => onGo(1)} aria-label="Next photo" className="ln-lb-btn absolute right-2 top-1/2 size-12 -translate-y-1/2 text-xl md:right-6">→</button>
          </>
        )}
      </div>
      <div className="flex flex-col items-center gap-3 px-4 pb-5 pt-4">
        <div className="text-center">
          <strong className="text-lg md:text-xl">{f.title}</strong>
          {f.category && <div className="ln-cap mt-1 opacity-70">{f.category}</div>}
        </div>
        {frames.length > 1 && (
          <div className="flex max-w-full gap-2 overflow-x-auto px-1 py-1" role="group" aria-label="All photos">
            {frames.map((t, i) => (
              <button key={i} type="button" className="ln-lb-th" aria-label={`Photo ${i + 1}`} aria-current={i === at} onClick={() => onPick(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** The photo gallery: filters by kind of shoot, one wide feature, then frames in mixed shapes; or a sliding film strip. Tap any photo to open it big; arrows, swipes, thumbnails and the keyboard move between photos. */
export function LensGallery({ frames, strip, empty }: { frames: Frame[]; strip?: boolean; empty: React.ReactNode[] }) {
  const cats = Array.from(new Set(frames.map((f) => f.category.trim()).filter(Boolean)));
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [cur, setCur] = useState({ x: 0, y: 0, on: false });

  const shown = cat ? frames.filter((f) => f.category.trim() === cat) : frames;
  const real = shown.filter((f) => f.src);
  const openAt = (f: Frame) => {
    const i = real.indexOf(f);
    if (i >= 0) setOpen(i);
  };
  const close = () => setOpen(null);
  const go = (d: number) => setOpen((i) => (i === null || real.length === 0 ? null : (i + d + real.length) % real.length));
  const box = open !== null && <Lightbox frames={real} at={open} onClose={close} onGo={go} onPick={setOpen} />;

  if (strip) {
    const reel = shown.length ? shown : frames;
    const row = (copy: number) =>
      reel.map((f, i) => (
        <button key={`${copy}-${i}`} type="button" className={`ln-frame ${i % 3 === 1 ? "w" : ""}`} onClick={() => openAt(f)} disabled={!f.src} aria-label={f.title || "Open photo"} aria-hidden={copy === 1 ? true : undefined} tabIndex={copy === 1 ? -1 : undefined}>
          {f.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.src} alt="" loading="lazy" className="object-cover" />
          ) : (
            empty[i % empty.length]
          )}
          <small>{String(i + 1).padStart(2, "0")}{String.fromCharCode(65 + (i % 3))}</small>
        </button>
      ));
    return (
      <>
        <div className="an-mq-clip an-bleed ln-film overflow-hidden">
          <div className="an-mq ln-strip flex w-max items-center gap-3 px-1.5">{row(0)}{row(1)}</div>
        </div>
        {box}
      </>
    );
  }

  const tile = (f: Frame, i: number, extra: string, delay: number) => (
    <button key={`${cat}-${i}`} type="button" className={`ln-tile ${extra}`} style={{ animationDelay: `${delay}ms` }} onClick={() => openAt(f)} disabled={!f.src} aria-label={f.title || "Open photo"}>
      {f.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={f.src} alt="" loading="lazy" className="object-cover" />
      ) : (
        empty[i % empty.length]
      )}
      {(f.title || f.category) && (
        <span className="ln-meta ln-ui block">
          <span className="ln-cap block opacity-75">{i === 0 ? "Featured" : pad(i)}{f.category ? ` · ${f.category}` : ""}</span>
          <strong className="mt-1 block text-[15px] md:text-lg">{f.title}</strong>
        </span>
      )}
    </button>
  );

  const [lead, ...rest] = shown;
  return (
    <>
      {frames.length > 0 && (
        <div className="ln-ui mb-5 flex flex-col gap-4 md:mb-7 md:flex-row md:items-center md:justify-between">
          {cats.length > 1 ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter photos">
              {["", ...cats].map((c) => (
                <button
                  key={c || "all"}
                  type="button"
                  aria-pressed={c === cat}
                  onClick={() => setCat(c)}
                  className="ln-pill min-h-11 cursor-pointer rounded-full border px-5 text-[15px] font-semibold"
                  style={c === cat ? { background: "linear-gradient(135deg, var(--ln-g1), var(--ln-g2))", color: "var(--an-btnt)", borderColor: "transparent" } : { background: "var(--ln-glass)", color: "var(--an-tx)", borderColor: "var(--an-line)" }}
                >
                  {c || "All"}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <span className="ln-cap" style={{ color: "var(--an-mu)" }}>{String(shown.length).padStart(2, "0")} frames{cat ? ` · ${cat}` : ""}</span>
        </div>
      )}
      <div onMouseMove={(e) => setCur({ x: e.clientX, y: e.clientY, on: !!(e.target as HTMLElement).closest(".ln-tile:not(:disabled)") })} onMouseLeave={() => setCur((c) => ({ ...c, on: false }))}>
        {lead && tile(lead, 0, "feature", 0)}
        <div className="ln-grid">{rest.map((f, k) => tile(f, k + 1, SHAPES[k % SHAPES.length], Math.min(k, 8) * 60 + 80))}</div>
      </div>
      <span className={`ln-cursor ln-ui ${cur.on ? "on" : ""}`} style={{ ["--x" as string]: `${cur.x}px`, ["--y" as string]: `${cur.y}px` }} aria-hidden="true">View</span>
      {box}
    </>
  );
}
