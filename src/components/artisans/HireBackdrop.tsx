"use client";

import { useEffect, useRef } from "react";
import type { Side } from "@/lib/trades";
import { cn } from "@/lib/utils";

/** Each side's greens: artisans warmer and lighter, professionals deeper and cooler. */
const tones: Record<Side, { a: string; b: string; line: string }> = {
  artisan: { a: "rgb(58 138 96 / 0.38)", b: "rgb(163 205 180 / 0.6)", line: "rgb(5 79 49 / 0.16)" },
  professional: { a: "rgb(3 56 34 / 0.40)", b: "rgb(45 122 128 / 0.36)", line: "rgb(2 44 27 / 0.20)" },
};

const grid = (color: string) => ({
  backgroundImage: `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
  backgroundSize: "36px 36px",
});

/**
 * Behind the Hire heading: a faint grid that lights up around the mouse, and a soft green glow
 * that drifts slowly. The greens shift when people switch between artisans and professionals.
 * Plain CSS: no images, and the mouse only moves two CSS variables. Phones get a still version.
 */
export function HireBackdrop({ side, children, className }: { side: Side; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
        el.style.setProperty("--spot", "1");
      });
    };
    const leave = () => el.style.setProperty("--spot", "0");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={ref} className={cn("hire-backdrop relative isolate", className)} style={{ "--mx": "70%", "--my": "30%", "--spot": "0" } as React.CSSProperties}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* Glow: both sides drawn, one faded in, so the switch is a smooth change */}
        {(Object.keys(tones) as Side[]).map((s) => (
          <div key={s} className={cn("absolute inset-0 transition-opacity duration-700 ease-out", s === side ? "opacity-100" : "opacity-0")}>
            <div className="hire-drift-a absolute -right-16 -top-40 h-[26rem] w-[26rem] rounded-full blur-3xl sm:h-[34rem] sm:w-[34rem]" style={{ background: `radial-gradient(circle, ${tones[s].a}, transparent 65%)` }} />
            <div className="hire-drift-b absolute -top-10 right-[28%] h-[18rem] w-[22rem] rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${tones[s].b}, transparent 65%)` }} />
          </div>
        ))}

        {/* Faint grid, fading out towards the bottom and the left */}
        <div
          className="absolute inset-0"
          style={{
            ...grid("rgb(11 15 14 / 0.06)"),
            maskImage: "radial-gradient(ellipse 70% 100% at 80% 0%, black 25%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 70% 100% at 80% 0%, black 25%, transparent 75%)",
          }}
        />

        {/* The same grid, stronger and green, only around the mouse */}
        {(Object.keys(tones) as Side[]).map((s) => (
          <div
            key={s}
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              ...grid(tones[s].line),
              opacity: s === side ? "var(--spot)" : 0,
              maskImage: "radial-gradient(220px circle at var(--mx) var(--my), black, transparent 70%)",
              WebkitMaskImage: "radial-gradient(220px circle at var(--mx) var(--my), black, transparent 70%)",
            }}
          />
        ))}

        {/* Settle into the page */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-paper" />
      </div>

      {children}

      <style>{`
        @keyframes hire-drift-a { 0%, 100% { transform: translate3d(0, 0, 0) scale(1); } 50% { transform: translate3d(-40px, 24px, 0) scale(1.06); } }
        @keyframes hire-drift-b { 0%, 100% { transform: translate3d(0, 0, 0); } 50% { transform: translate3d(36px, 18px, 0); } }
        .hire-drift-a { animation: hire-drift-a 16s ease-in-out infinite; }
        .hire-drift-b { animation: hire-drift-b 20s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .hire-drift-a, .hire-drift-b { animation: none; } }
      `}</style>
    </div>
  );
}
