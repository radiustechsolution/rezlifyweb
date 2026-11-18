"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A real 3D shop built from CSS planes (no images, no 3D library).
 * It turns with the mouse on desktop, with page scroll everywhere,
 * and sways a little on its own. Floating cards always face the viewer.
 * People who ask for reduced motion get a still shop.
 */

type V3 = [number, number, number];

const W = 240; // building width
const H = 190; // building height
const D = 170; // building depth
const AW = 58; // awning length
const TILT = 52; // awning angle
const AWY = Math.cos((TILT * Math.PI) / 180) * AW;
const AWZ = Math.sin((TILT * Math.PI) / 180) * AW;

const WALL = { front: "#f7f1e6", right: "#eadfca", left: "#d6c8ae", top: "#24302b" };

function Face({
  w,
  h,
  t,
  style,
  className,
  both,
  children,
}: {
  w: number;
  h: number;
  t: string;
  style?: CSSProperties;
  className?: string;
  both?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn("absolute left-0 top-0 overflow-hidden", !both && "[backface-visibility:hidden]", className)}
      style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: t, ...style }}
    >
      {children}
    </div>
  );
}

/** A box standing on the ground at `at` (x, ground y, z). */
function Box({
  w,
  h,
  d,
  at = [0, 0, 0],
  c,
  front,
  right,
  left,
  top,
}: {
  w: number;
  h: number;
  d: number;
  at?: V3;
  c: { front: string; right: string; left?: string; top: string };
  front?: ReactNode;
  right?: ReactNode;
  left?: ReactNode;
  top?: ReactNode;
}) {
  const [x, y, z] = at;
  return (
    <div className="absolute left-0 top-0 [transform-style:preserve-3d]" style={{ transform: `translate3d(${x}px,${y}px,${z}px)` }}>
      <Face w={w} h={h} t={`translateY(${-h / 2}px) translateZ(${d / 2}px)`} style={{ background: c.front }}>
        {front}
      </Face>
      <Face w={w} h={h} t={`translateY(${-h / 2}px) rotateY(180deg) translateZ(${d / 2}px)`} style={{ background: c.left ?? c.right }} />
      <Face w={d} h={h} t={`translateY(${-h / 2}px) rotateY(90deg) translateZ(${w / 2}px)`} style={{ background: c.right }}>
        {right}
      </Face>
      <Face w={d} h={h} t={`translateY(${-h / 2}px) rotateY(-90deg) translateZ(${w / 2}px)`} style={{ background: c.left ?? c.right }}>
        {left}
      </Face>
      <Face w={w} h={d} t={`translateY(${-h}px) rotateX(90deg)`} style={{ background: c.top }}>
        {top}
      </Face>
    </div>
  );
}

/** A card hanging in space that always turns to face the viewer. */
function Floater({ at, delay = 0, children }: { at: V3; delay?: number; children: ReactNode }) {
  const [x, y, z] = at;
  return (
    <div
      className="absolute left-0 top-0 [transform-style:preserve-3d]"
      style={{ transform: `translate3d(${x}px,${y}px,${z}px) rotateY(calc(var(--ry) * -1deg)) rotateX(calc(var(--rx) * -1deg))` }}
    >
      <div className="w-max -translate-x-1/2 -translate-y-1/2">
        <div className="animate-float motion-reduce:animate-none" style={{ animationDelay: `${delay}s` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Goods() {
  return (
    <div className="absolute inset-0 flex flex-col justify-end gap-[7px] p-2.5">
      <div className="flex items-end justify-around">
        <span className="h-7 w-4 rounded-[3px] border-2 border-ink bg-brand-200" />
        <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden>
          <path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3Z" fill="#3a8a60" />
        </svg>
        <span className="relative h-6 w-7 rounded-[4px] bg-brand-300">
          <span className="absolute -top-2 left-1/2 h-3 w-4 -translate-x-1/2 rounded-t-full border-2 border-b-0 border-brand-500" />
        </span>
      </div>
      <span className="h-[3px] rounded-full bg-brand-300/80" />
      <div className="flex items-end justify-around">
        <span className="h-4 w-8 rounded-[3px] bg-ink-3" />
        <span className="h-5 w-5 rounded-full border-[3px] border-brand-400 bg-brand-100" />
        <span className="h-6 w-5 rounded-[3px] bg-white shadow-sm" />
      </div>
      <span className="h-[3px] rounded-full bg-brand-300/80" />
    </div>
  );
}

function ShopFront() {
  return (
    <div className="relative h-full w-full">
      {/* Sign */}
      <div className="absolute inset-x-3 top-2.5 flex h-8 items-center justify-center gap-2 rounded-md bg-brand-500 shadow-[inset_0_-3px_0_rgb(0_0_0/0.2)]">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 4h2l2.2 10.5h10.3L20 7H7" />
          <circle cx="9" cy="19" r="1.4" fill="#fff" />
          <circle cx="17" cy="19" r="1.4" fill="#fff" />
        </svg>
        <span className="text-[13px] font-extrabold tracking-[0.2em] text-white">YOUR SHOP</span>
      </div>
      {/* Window */}
      <div className="absolute bottom-4 left-4 top-[70px] w-[128px] overflow-hidden rounded-md border-[5px] border-[#e0d4bd] bg-gradient-to-br from-[#e5f2ea] to-[#c7e0d1]">
        <Goods />
        <span className="absolute -left-6 top-0 h-[140%] w-8 rotate-[25deg] bg-white/40" />
      </div>
      {/* Door */}
      <div className="absolute bottom-0 right-4 top-[64px] w-[70px] rounded-t-md border-[5px] border-b-0 border-[#e0d4bd] bg-brand-600">
        <div className="absolute inset-x-2 top-2 h-[54px] rounded-sm bg-gradient-to-br from-brand-300/70 to-brand-400/50" />
        <span className="absolute right-2 top-[72px] h-2.5 w-2.5 rounded-full bg-white" />
        <span className="absolute left-1/2 top-[26px] -translate-x-1/2 rounded-[3px] bg-white px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-brand-600 shadow">
          OPEN
        </span>
      </div>
      {/* Step */}
      <span className="absolute inset-x-0 bottom-0 h-1.5 bg-[#d9ccb3]" />
    </div>
  );
}

function SideWall() {
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-x-0 bottom-0 h-6 bg-[#dccfb6]" />
      {/* Painted cart logo on the side */}
      <div className="absolute left-1/2 top-9 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full bg-brand-500 shadow-[inset_0_-4px_0_rgb(0_0_0/0.18)]">
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 4h2l2.2 10.5h10.3L20 7H7" />
          <circle cx="9" cy="19" r="1.4" fill="#fff" />
          <circle cx="17" cy="19" r="1.4" fill="#fff" />
          
        </svg>
      </div>
      <div className="absolute bottom-10 left-1/2 h-12 w-24 -translate-x-1/2 rounded-sm border-4 border-[#d8cab0] bg-gradient-to-br from-[#d7ebe0] to-[#b5d3c2]" />
    </div>
  );
}

function Leaf({ t }: { t: string }) {
  return (
    <Face w={46} h={54} t={t} both>
      <svg viewBox="0 0 46 54" className="h-full w-full" aria-hidden>
        <path d="M23 54C23 36 8 30 6 12c10 2 17 12 17 26" fill="#3a8a60" />
        <path d="M23 54c0-20 12-28 18-44-10 4-17 14-18 32" fill="#6fae8a" />
        <path d="M23 54V20" stroke="#054f31" strokeWidth="2" />
      </svg>
    </Face>
  );
}

const chip = "flex items-center gap-2 whitespace-nowrap rounded-2xl bg-white px-3 py-2 text-[13px] font-bold text-ink shadow-[0_14px_34px_-14px_rgb(11_15_14/0.28)] ring-1 ring-line";

export function Store3D({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let sp = 0;
    let raf = 0;
    let running = false;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const tick = (t: number) => {
      const r = el.getBoundingClientRect();
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight));
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      sp += (p - sp) * 0.1;
      const ry = -30 + cx * 18 + sp * 34 + Math.sin(t / 2600) * 3;
      const rx = -15 - cy * 7 + sp * 6;
      el.style.setProperty("--ry", ry.toFixed(2));
      el.style.setProperty("--rx", rx.toFixed(2));
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        raf = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(el);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("relative select-none", className)}
      style={{ "--rx": -15, "--ry": -30 } as CSSProperties}
    >
      <div
        className="absolute left-1/2 top-1/2 h-[540px] w-[640px] -translate-x-1/2 -translate-y-1/2 scale-[0.5] min-[360px]:scale-[0.58] sm:scale-[0.8] lg:scale-[0.95] xl:scale-[1.05]"
        style={{ perspective: "1400px" }}
      >
        <div
          className="absolute left-1/2 top-[66%] [transform-style:preserve-3d]"
          style={{ transform: "rotateX(calc(var(--rx) * 1deg)) rotateY(calc(var(--ry) * 1deg))" }}
        >
          {/* Ground */}
          <Face
            w={500}
            h={500}
            t="rotateX(90deg)"
            className="rounded-full"
            style={{ background: "radial-gradient(circle, rgb(5 79 49 / 0.10) 0%, rgb(5 79 49 / 0.04) 55%, transparent 70%)" }}
          />
          <Face
            w={W + 120}
            h={D + 130}
            t="translateY(-1px) translateZ(30px) rotateX(90deg)"
            className="rounded-[28px]"
            style={{ background: "#e4ddcf", boxShadow: "inset 0 0 0 6px #d3cab8" }}
          />
          <Face w={W + 40} h={D + 30} t="translateY(-2px) translateX(18px) translateZ(-6px) rotateX(90deg)" className="rounded-3xl bg-black/25 blur-md" />

          {/* Building */}
          <Box
            w={W}
            h={H}
            d={D}
            c={WALL}
            front={<ShopFront />}
            right={<SideWall />}
            top={
              <div className="h-full w-full shadow-[inset_0_0_0_7px_#34423c]">
                <div className="absolute inset-x-6 top-6 grid grid-cols-3 gap-1.5 opacity-70">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} className="h-8 rounded-[3px] bg-gradient-to-br from-[#4a5752] to-[#36423d]" />
                  ))}
                </div>
              </div>
            }
          />
          {/* Rooftop unit */}
          <Box w={34} h={20} d={26} at={[70, -H, 40]} c={{ front: "#cfd6d2", right: "#b5bfba", top: "#e3e8e5" }} />

          {/* Awning */}
          <Face
            w={W + 24}
            h={AW}
            t={`translate3d(0px, ${-H + 46}px, ${D / 2}px) rotateX(${TILT}deg) translateY(${AW / 2}px)`}
            style={{ background: "repeating-linear-gradient(90deg, #054f31 0 26px, #fbf8f1 26px 52px)" }}
          />
          <Face
            w={W + 24}
            h={13}
            t={`translate3d(0px, ${-H + 46 + AWY + 6}px, ${D / 2 + AWZ}px)`}
            style={{
              background: "repeating-linear-gradient(90deg, #054f31 0 26px, #fbf8f1 26px 52px)",
              WebkitMask: "radial-gradient(circle at 13px 0, #000 13px, transparent 13.5px) 0 0 / 26px 13px repeat-x",
              mask: "radial-gradient(circle at 13px 0, #000 13px, transparent 13.5px) 0 0 / 26px 13px repeat-x",
            }}
          />
          <Face
            w={Math.round(AWZ)}
            h={Math.round(AWY)}
            t={`translate3d(${W / 2 + 12}px, ${-H + 46 + AWY / 2}px, ${D / 2 + AWZ / 2}px) rotateY(90deg)`}
            style={{ background: "#043d26", clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
          />
          <Face
            w={Math.round(AWZ)}
            h={Math.round(AWY)}
            t={`translate3d(${-W / 2 - 12}px, ${-H + 46 + AWY / 2}px, ${D / 2 + AWZ / 2}px) rotateY(-90deg)`}
            style={{ background: "#043d26", clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
          />

          {/* Plant */}
          <Box w={24} h={26} d={24} at={[-W / 2 - 28, 0, D / 2 + 26]} c={{ front: "#e4ddcf", right: "#d3cab8", top: "#5f6763" }} />
          <div className="absolute left-0 top-0 [transform-style:preserve-3d]" style={{ transform: `translate3d(${-W / 2 - 28}px, -52px, ${D / 2 + 26}px)` }}>
            <Leaf t="rotateY(0deg)" />
            <Leaf t="rotateY(90deg)" />
          </div>

          {/* Crate of goods */}
          <Box
            w={34}
            h={28}
            d={30}
            at={[W / 2 + 34, 0, D / 2 + 30]}
            c={{ front: "#d9a85b", right: "#bf8f45", top: "#7a5520" }}
            front={<div className="h-full w-full bg-[repeating-linear-gradient(0deg,transparent_0_8px,rgb(0_0_0/0.12)_8px_10px)]" />}
            top={
              <div className="flex h-full items-center justify-center gap-1">
                <span className="h-3 w-3 rounded-full bg-brand-300" />
                <span className="h-3 w-3 rounded-full bg-brand-400" />
                <span className="h-3 w-3 rounded-full bg-brand-500" />
              </div>
            }
          />

          {/* Street lamp */}
          <Box w={6} h={150} d={6} at={[W / 2 + 72, 0, D / 2 + 70]} c={{ front: "#2b312f", right: "#1c2220", top: "#2b312f" }} />
          <Box w={18} h={14} d={18} at={[W / 2 + 72, -150, D / 2 + 70]} c={{ front: "#f7f1e6", right: "#eadfca", top: "#2b312f" }} />
        </div>

        {/* Floating cards live in their own layer, so they always sit in front of the shop */}
        <div
          className="absolute left-1/2 top-[66%] [transform-style:preserve-3d]"
          style={{ transform: "rotateX(calc(var(--rx) * 1deg)) rotateY(calc(var(--ry) * 1deg))" }}
        >

          {/* Floating cards */}
          <Floater at={[150, -H - 70, 10]} delay={0}>
            <svg viewBox="0 0 48 60" className="h-16 w-14 drop-shadow-[0_14px_18px_rgb(11_15_14/0.25)]" aria-hidden>
              <path d="M24 58S4 38 4 22a20 20 0 0 1 40 0c0 16-20 36-20 36Z" fill="#fff" />
              <circle cx="24" cy="22" r="9" fill="#054f31" />
              <circle cx="24" cy="22" r="4" fill="#fff" />
            </svg>
          </Floater>
          <Floater at={[-165, -H + 10, 70]} delay={1.2}>
            <span className={chip}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 12.5 4 4 8-9" />
                </svg>
              </span>
              Verified business
            </span>
          </Floater>
          <Floater at={[185, -100, 140]} delay={2.4}>
            <span className="block max-w-[190px] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-ink shadow-[0_14px_34px_-14px_rgb(11_15_14/0.28)] ring-1 ring-line">
              Hi, I&apos;m coming to your shop now
            </span>
          </Floater>
          <Floater at={[-120, -20, 170]} delay={0.6}>
            <span className={chip}>
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand-500" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 11 18-8-8 18-2-8-8-2Z" />
              </svg>
              Directions · 1.2 km
            </span>
          </Floater>
        </div>
      </div>
    </div>
  );
}
