"use client";

import { useEffect, useState } from "react";

const SLIDE_MS = 6000;
const pad = (n: number) => String(n).padStart(2, "0");

/** The opening: a full-width photo that fades into the next and leans a little with the mouse, a big headline mixing plain and italic words, and a small card with a note and a button. */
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
  place: string;
  still?: boolean;
}) {
  const [at, setAt] = useState(0);
  const [lean, setLean] = useState({ x: 0, y: 0 });
  const count = Math.max(photos.length, 1);

  useEffect(() => {
    if (still || count < 2) return;
    const t = window.setTimeout(() => setAt((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [at, count, still]);

  return (
    <section
      id="top"
      onMouseMove={still ? undefined : (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setLean({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
      className="an-bleed relative mt-3 flex min-h-[640px] flex-col justify-end overflow-hidden text-white md:min-h-[min(880px,100svh)]"
      style={{ background: "var(--ln-sage)", ["--px" as string]: lean.x, ["--py" as string]: lean.y }}
    >
      <div className="absolute inset-0" aria-hidden="true">
        {(photos.length ? photos : [""]).map((src, i) => (
          <div key={i} className={`ln-slide ${i === at ? "on" : ""}`}>
            <div className="ln-zoom">
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="object-cover" loading={i === 0 ? "eager" : "lazy"} />
              ) : (
                <div className="an-ph" />
              )}
            </div>
          </div>
        ))}
        <div className="ln-tint absolute inset-0" />
        <div className="ln-shade absolute inset-0" />
        <i className="ln-plus left-[8%] top-[34%]" />
        <i className="ln-plus left-[30%] top-[34%] hidden md:block" />
        <i className="ln-plus left-[52%] top-[34%] hidden md:block" />
        <i className="ln-plus left-[74%] top-[34%] hidden md:block" />
      </div>

      <div className="ln-ui absolute inset-x-5 top-6 flex items-center justify-between gap-3 text-[13px] font-semibold md:inset-x-[48px] md:top-8">
        <span className="flex items-center gap-2.5">
          {photos.length > 1 && (
            <span className="flex -space-x-2" aria-hidden="true">
              {photos.slice(0, 4).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="size-7 rounded-full border-2 border-white object-cover" />
              ))}
            </span>
          )}
          {badge}
        </span>
        <span className="hidden md:inline">{place}</span>
      </div>

      <div className="relative mx-auto grid w-full max-w-[1232px] items-end gap-6 px-5 pb-[84px] md:grid-cols-[1fr_340px] md:gap-10 md:px-6 md:pb-[72px]">
        <h1 className="an-big m-0 text-[clamp(60px,15vw,200px)] leading-[.88] md:text-[clamp(60px,11.5vw,180px)]">
          {start}
          <br />
          <span className="ln-it">{end}</span>
        </h1>
        <div className="ln-ui flex flex-col gap-4 rounded-[24px] p-5 backdrop-blur-xl md:p-6" style={{ background: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.3)" }}>
          <p className="m-0 text-base leading-[1.5] md:text-[17px]">{intro}</p>
          <div className="flex flex-wrap gap-2.5">
            <a href={primaryHref} className="ln-pill flex min-h-12 items-center gap-2 rounded-full bg-white px-6 font-bold no-underline" style={{ color: "#111" }}>
              {primaryLabel} <span aria-hidden="true">↗</span>
            </a>
            <a href={secondaryHref} className="ln-pill flex min-h-12 items-center rounded-full border px-5 font-semibold text-white no-underline" style={{ borderColor: "rgba(255,255,255,.5)" }}>
              {secondaryLabel}
            </a>
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="ln-ui absolute inset-x-5 bottom-6 flex items-center gap-3 text-[12px] font-semibold tracking-[.12em] md:inset-x-[48px] md:bottom-7">
          <span>{pad(at + 1)}</span>
          <span className="ln-bar w-[120px]" aria-hidden="true">
            <i key={at} style={{ ["--ln-ms" as string]: `${SLIDE_MS}ms`, animationPlayState: still ? "paused" : "running" }} />
          </span>
          <span className="opacity-70">{pad(count)}</span>
        </div>
      )}
    </section>
  );
}
