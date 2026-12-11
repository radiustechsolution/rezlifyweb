"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { Slide } from "./slides";
import { Icon, isIconKey } from "./icons";

/**
 * The slider hero, shared by the shop designs: each slide has its own photo, words and button. They change by themselves unless the owner
 * switched sliding off (then only the first shows), and never move for visitors who ask their device for less motion.
 */
export function HeroSlider({ slides, auto, edge = false, minHeight = "clamp(380px, 46vw, 500px)" }: { slides: Slide[]; auto: boolean; /** Run from one edge of the screen to the other, with the words kept in the page column. */ edge?: boolean; minHeight?: string }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const shown = auto ? slides : slides.slice(0, 1);
  const many = shown.length > 1;

  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setAt((n) => (n + 1) % shown.length), 6000);
    return () => window.clearInterval(timer);
  }, [many, paused, shown.length]);

  const current = at % shown.length;
  const go = (n: number) => setAt((n + shown.length) % shown.length);
  const tones = ["var(--hm-ink)", "var(--an-act)", "var(--hm-ink)"];

  return (
    <div
      className={cn("relative overflow-hidden rounded-[22px] md:rounded-[30px]", edge && "an-bleed")}
      style={{ minHeight, background: "var(--hm-ink)", color: "var(--hm-ink-tx)" }}
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {shown.map((s, i) => (
        <div key={i} inert={i !== current} aria-hidden={i !== current} className={cn("absolute inset-0 flex items-center transition-opacity duration-700", i === current ? "opacity-100" : "pointer-events-none opacity-0")} style={{ background: s.photo ? undefined : tones[i % tones.length] }}>
          {s.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.photo} alt="" loading={i === 0 ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover" />
          )}
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(8,18,40,.86) 0%, rgba(8,18,40,.55) 55%, rgba(8,18,40,.12) 100%)" }} />
          <div className={cn("relative flex w-full flex-col items-start gap-3 py-10 text-white md:gap-5", edge ? "mx-auto max-w-[1232px] px-3 md:px-6" : "max-w-[640px] px-6 md:pl-[72px] md:pr-16")}>
            {s.tag && <span className="rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>{s.tag}</span>}
            <h2 className="an-big m-0 max-w-[640px] text-[clamp(30px,5vw,62px)] leading-[1.02]">{s.title}</h2>
            {s.text && <p className="m-0 max-w-[480px] text-base leading-[1.55] opacity-90 md:text-lg">{s.text}</p>}
            <a href={s.href} {...(/^https?:\/\//i.test(s.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="an-btn mt-1 inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-bold no-underline md:min-h-[54px] md:px-8" style={{ background: "#fff", color: "#0B1730" }}>
              {isIconKey(s.icon) && <Icon name={s.icon} size={18} />}
              {s.label || "Shop now"}{isIconKey(s.icon) ? null : " →"}
            </a>
          </div>
        </div>
      ))}
      {many && (
        <>
          <button type="button" onClick={() => go(current - 1)} aria-label="Previous slide" className="absolute left-2 top-1/2 z-[2] flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 text-xl md:left-4" style={{ background: "rgba(255,255,255,.88)", color: "#0B1730" }}>‹</button>
          <button type="button" onClick={() => go(current + 1)} aria-label="Next slide" className="absolute right-2 top-1/2 z-[2] flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 text-xl md:right-4" style={{ background: "rgba(255,255,255,.88)", color: "#0B1730" }}>›</button>
          <div className={cn("absolute z-[2] flex gap-1.5", edge ? "inset-x-0 bottom-4 mx-auto w-full max-w-[1232px] px-3 md:bottom-6 md:px-6" : "bottom-4 left-6 md:bottom-6 md:left-[72px]")}>
            {shown.map((_, i) => (
              <button key={i} type="button" onClick={() => go(i)} aria-label={`Show slide ${i + 1}`} aria-current={i === current} className="size-2.5 cursor-pointer rounded-full border-0 p-0" style={{ background: "#fff", opacity: i === current ? 1 : 0.45 }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
