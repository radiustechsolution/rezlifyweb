"use client";

import { useEffect, useRef } from "react";

const HUES = ["#1dcf9f", "#19c3c9", "#3b9bf0", "#9be15d", "#ffffff"];

/**
 * The Rezlify AI mark with its glow and drifting dots. With `opening`, the dots gather in,
 * the mark grows into place, and most dots then fade away.
 */
export function Emblem({ size, opening = false }: { size: number; opening?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const badge = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dots = Array.from({ length: 110 }, (_, i) => ({
      a: Math.random() * 6.283,
      r: 0.26 + Math.pow(Math.random(), 1.5) * 0.22,
      v: (0.05 + Math.random() * 0.16) * (i % 4 ? 1 : -1),
      s: 0.9 + Math.random() * 1.5,
      h: HUES[i % HUES.length],
      p: Math.random() * 6.283,
      stay: i % 6 === 0,
    }));
    const start = performance.now();
    let raf = 0;
    const paint = (now: number) => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * d)) {
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
      }
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, w, h);
      const t = now / 1000;
      const g = calm ? 1 : Math.min(1, Math.max(0, (now - start) / 2200));
      const e = 1 - Math.pow(1 - g, 3);
      const gone = opening ? (calm ? 1 : Math.min(1, Math.max(0, (now - start - 4600) / 2600))) : 0;
      for (const q of dots) {
        const r = (q.r * e + (0.75 + q.r) * (1 - e)) * w;
        const a = q.a + t * q.v + (1 - e) * 2.4;
        const keep = q.stay ? 1 - 0.55 * gone : 1 - gone;
        x.globalAlpha = (0.3 + 0.7 * Math.abs(Math.sin(t * 1.2 + q.p))) * Math.min(1, g * 2) * keep * Math.max(0, Math.min(1, (0.495 - r / w) / 0.05));
        x.fillStyle = q.h;
        x.beginPath();
        x.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, q.s, 0, 6.283);
        x.fill();
      }
    };
    const loop = (now: number) => {
      paint(now);
      raf = requestAnimationFrame(loop);
    };
    if (calm) paint(start);
    else raf = requestAnimationFrame(loop);

    const animations =
      opening && !calm && badge.current
        ? [
            badge.current.animate([{ opacity: 0, transform: "scale(.82)" }, { opacity: 1, transform: "none" }], {
              duration: 1500,
              delay: 300,
              easing: "cubic-bezier(.2,.7,.2,1)",
              fill: "backwards",
            }),
            badge.current.animate([{ filter: "brightness(.6)" }, { filter: "brightness(1.4) saturate(1.2)", offset: 0.7 }, { filter: "none" }], {
              duration: 2600,
              delay: 300,
              fill: "backwards",
            }),
          ]
        : [];
    return () => {
      cancelAnimationFrame(raf);
      animations.forEach((a) => a.cancel());
    };
  }, [opening]);

  return (
    <div className="core" style={{ width: size }}>
      <canvas ref={canvas} className="dots" aria-hidden="true" />
      <div ref={badge} className={opening ? "rz-badge settles" : "rz-badge"}>
        <i className="aura" />
        <i className="edge" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rezai-mark.svg" alt="Rezlify AI" />
      </div>
    </div>
  );
}
