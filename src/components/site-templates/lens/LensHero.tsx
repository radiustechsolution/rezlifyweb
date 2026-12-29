"use client";

import { useEffect, useState } from "react";
import "../shared/openings.css";

const SLIDE_MS = 6000;
const pad = (n: number) => String(n).padStart(3, "0");
/** The frame is three photos side by side on a computer and one on a phone. */
const COLUMNS = 3;

/** The opening seen through a camera: the thirds grid, the corner marks, a focus point that moves where you tap, and a shutter button that brings the next photos. */
export function LensHero({
  photos,
  headline,
  intro,
  primary,
  secondary,
  still,
}: {
  photos: string[];
  headline: string;
  intro: string;
  primary: React.ReactNode;
  secondary: React.ReactNode;
  still?: boolean;
}) {
  const [shot, setShot] = useState(0);
  const [focus, setFocus] = useState({ x: 50, y: 40 });
  const count = photos.length;
  const columns = Math.min(Math.max(count, 1), COLUMNS);
  const turns = Math.max(1, Math.ceil(count / columns));
  const at = (n: number) => (count ? photos[n % count] : "");

  useEffect(() => {
    if (still || turns < 2) return;
    const t = window.setTimeout(() => setShot((s) => s + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [shot, turns, still]);

  const first = (shot % turns) * columns;
  const view = Array.from({ length: columns }, (_, i) => at(first + i));
  /** On a phone only one column shows, so the middle of the three comes first in view. */
  const main = columns === COLUMNS ? 1 : 0;
  const roll = count > columns ? Array.from({ length: Math.min(3, count - columns) }, (_, i) => at(first + columns + i)) : [];

  return (
    <section id="top" className="an-bleed px-3 pt-3">
      <div className="ln-open relative overflow-hidden rounded-[18px] bg-black text-white">
        <div className="absolute inset-0 flex gap-[3px]">
          {view.map((src, i) => (
            <div key={`${shot}-${i}`} className={`ln-col min-w-0 flex-1 overflow-hidden ${i === main ? "" : "max-md:hidden"}`}>
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="size-full object-cover" loading={shot === 0 ? "eager" : "lazy"} />
              ) : (
                <div className="ln-empty size-full" role="img" aria-label="Photo placeholder" />
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label="Move the focus point"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX || e.clientY) setFocus({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          className="ln-shade absolute inset-0 size-full cursor-crosshair border-0 p-0"
        />

        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <i className="ln-third inset-y-0 left-1/3 w-px" />
          <i className="ln-third inset-y-0 left-2/3 w-px" />
          <i className="ln-third inset-x-0 top-1/3 h-px" />
          <i className="ln-third inset-x-0 top-2/3 h-px" />
          <div className="ln-corners absolute inset-[18px]"><i /><i /><i /><i /></div>
          <i className="ln-focus" style={{ left: `${focus.x}%`, top: `${focus.y}%` }} />
          <div className="absolute inset-x-[34px] top-[30px] flex items-center justify-between gap-3 text-[12px] tracking-[.14em] tabular-nums">
            <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#FF5A4E]" />RAW</span>
            <span>[ {pad((shot % turns) + 1)} ]</span>
            <span className="flex items-center gap-[3px]"><span className="flex h-3 w-[26px] rounded-[2px] border border-white p-px"><span className="w-[70%] bg-white" /></span><span className="h-[5px] w-0.5 bg-white" /></span>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 p-9 md:p-12">
          <div className="min-w-0 flex-[1_1_300px]">
            <h1 className="an-big pointer-events-auto m-0 max-w-[660px] text-[clamp(38px,5.6vw,80px)] leading-[1.02]">{headline}</h1>
            {intro && <p className="pointer-events-auto mb-0 mt-3.5 max-w-[440px] leading-[1.6] opacity-90">{intro}</p>}
            <div className="pointer-events-auto mt-5 flex flex-wrap gap-3">{primary}{secondary}</div>
          </div>
          {turns > 1 && (
            <div className="pointer-events-auto flex items-center gap-4">
              <div className="flex gap-1.5" aria-hidden="true">
                {roll.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={src} alt="" className="h-[58px] w-[46px] rounded-[3px] border-2 border-white object-cover" />
                ))}
              </div>
              <button type="button" onClick={() => setShot((s) => s + 1)} aria-label="Take the next photograph" className="size-[78px] flex-none cursor-pointer rounded-full border-[3px] border-white bg-transparent p-1.5">
                <span className="block size-full rounded-full bg-white" />
              </button>
            </div>
          )}
        </div>

        {shot > 0 && (
          <div key={shot} className="ln-blink pointer-events-none absolute inset-0" aria-hidden="true"><i /><i /></div>
        )}
      </div>
    </section>
  );
}
