"use client";

import { useEffect, useState } from "react";

const SLIDE_MS = 6000;
const pad = (n: number) => String(n).padStart(3, "0");
const BARS = [38, 62, 80, 54, 92, 70, 46, 84, 60, 36, 74, 52];

/** The opening: a full-screen photo that fades into the next, seen through a glowing camera viewfinder (corner brackets, a focus square, a live histogram, the camera settings and a rail of thumbnails). */
export function LensHero({
  photos,
  badge,
  start,
  end,
  intro,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  exif,
  place,
  still,
}: {
  photos: string[];
  badge: string;
  start: string;
  end: string;
  intro: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  exif: string;
  place: string;
  still?: boolean;
}) {
  const [at, setAt] = useState(0);
  const count = Math.max(photos.length, 1);

  useEffect(() => {
    if (still || count < 2) return;
    const t = window.setTimeout(() => setAt((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [at, count, still]);

  return (
    <section id="top" className="an-bleed relative mt-2 flex min-h-[640px] flex-col justify-end overflow-hidden text-white md:min-h-[min(900px,100svh)]" style={{ background: "#05070D" }}>
      <div className="absolute inset-0" aria-hidden="true">
        {(photos.length ? photos : [""]).map((src, i) => (
          <div key={i} className={`ln-slide ${i === at ? "on" : ""}`}>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="object-cover" loading={i === 0 ? "eager" : "lazy"} />
            ) : (
              <div className="an-ph" />
            )}
          </div>
        ))}
        <div className="ln-shade absolute inset-0" />
        <div className="ln-hero-glow absolute inset-0" />
      </div>

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <i className="ln-br tl" />
        <i className="ln-br tr" />
        <i className="ln-br bl" />
        <i className="ln-br br" />
        <i className="ln-focus hidden md:block" />
      </div>

      <div className="ln-ui absolute inset-x-5 top-6 flex items-start justify-between gap-3 md:inset-x-[60px] md:top-[52px]">
        <span className="ln-glass ln-cap flex items-center gap-2.5 rounded-full px-4 py-2.5" style={{ color: "#fff", background: "rgba(8,10,18,.45)", borderColor: "rgba(255,255,255,.18)" }}>
          <span className="ln-rec size-2 rounded-full" style={{ background: "var(--ln-g3)" }} />
          {badge || "Booking now"}
        </span>
        <div className="ln-glass hidden items-center gap-4 rounded-2xl px-4 py-3 md:flex" style={{ background: "rgba(8,10,18,.45)", borderColor: "rgba(255,255,255,.18)" }}>
          <span className="ln-hist flex h-9 w-[84px] items-end gap-[3px]" aria-hidden="true">
            {BARS.map((h, i) => (
              <i key={i} style={{ height: `${h}%`, animationDelay: `${(i % 6) * 0.18}s` }} />
            ))}
          </span>
          <span className="ln-cap leading-[1.5]" style={{ color: "rgba(255,255,255,.85)" }}>
            {place || "Live view"}
          </span>
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-[1232px] flex-col gap-5 px-5 pb-[92px] md:gap-7 md:px-6 md:pb-[130px]">
        <h1 className="an-big m-0 text-[clamp(60px,15vw,200px)] leading-[.9] md:text-[clamp(60px,12vw,190px)]">
          {start}
          <br />
          <span className="ln-grad">{end}</span>
        </h1>
        <p className="ln-ui m-0 max-w-[540px] text-base leading-[1.6] md:text-xl" style={{ color: "rgba(255,255,255,.82)" }}>{intro}</p>
        <div className="ln-ui flex flex-wrap gap-3">
          <a href={primaryHref} className="ln-pill ln-btn flex min-h-[56px] items-center gap-2.5 rounded-full px-7 text-base font-bold no-underline md:min-h-[60px] md:text-[17px]" style={{ color: "var(--an-btnt)" }}>
            {primaryLabel} <span aria-hidden="true">↗</span>
          </a>
          <a href={secondaryHref} className="ln-pill ln-glass flex min-h-[56px] items-center rounded-full px-7 text-base font-semibold text-white no-underline md:min-h-[60px] md:text-[17px]" style={{ background: "rgba(8,10,18,.4)", borderColor: "rgba(255,255,255,.22)" }}>
            {secondaryLabel}
          </a>
        </div>
      </div>

      <div className="ln-ui absolute inset-x-5 bottom-6 flex items-end justify-between gap-4 md:inset-x-[60px] md:bottom-[52px]">
        <span className="ln-glass ln-cap max-w-[58%] rounded-full px-4 py-2.5" style={{ color: "rgba(255,255,255,.9)", background: "rgba(8,10,18,.45)", borderColor: "rgba(255,255,255,.18)" }}>{exif}</span>
        <span className="flex items-end gap-4">
          {count > 1 && (
            <span className="hidden gap-2 md:flex" role="group" aria-label="Photos">
              {photos.map((src, i) => (
                <button key={i} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === at} onClick={() => setAt(i)} className="ln-thumb size-[54px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" />
                </button>
              ))}
            </span>
          )}
          <span className="flex flex-col items-end gap-2">
            <span className="ln-glass ln-cap rounded-full px-3.5 py-2" style={{ color: "#fff", background: "rgba(8,10,18,.45)", borderColor: "rgba(255,255,255,.18)" }}>{pad(at + 1)} / {pad(count)}</span>
            {count > 1 && (
              <span className="ln-bar w-[110px]" aria-hidden="true">
                <i key={at} style={{ ["--ln-ms" as string]: `${SLIDE_MS}ms`, animationPlayState: still ? "paused" : "running" }} />
              </span>
            )}
          </span>
        </span>
      </div>
    </section>
  );
}
