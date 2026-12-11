"use client";

import { useState } from "react";

type Review = { name?: string; text?: string; role?: string };

/** One review at a time on a light panel, with arrows to flip through them. */
export function Reviews({ list, starColor }: { list: Review[]; starColor?: string }) {
  const [at, setAt] = useState(0);
  const r = list[Math.min(at, list.length - 1)];
  if (!r) return null;
  const many = list.length > 1;
  const go = (d: number) => setAt((i) => (i + d + list.length) % list.length);

  return (
    <figure key={at} className="m-0 flex flex-col gap-5 md:gap-6">
      <span role="img" aria-label="Rating out of 5" className="text-xl tracking-[5px] md:text-[22px]" style={starColor ? { color: starColor } : undefined}>★★★★★</span>
      <blockquote className="an-big m-0 text-[24px] font-medium leading-[1.22] md:text-[34px]" style={{ fontWeight: 500, letterSpacing: "-0.02em" }}>“{r.text}”</blockquote>
      <figcaption className="flex flex-wrap items-center justify-between gap-4 border-t pt-[18px] text-[15px]" style={{ borderColor: "color-mix(in srgb, currentColor 20%, transparent)" }}>
        <strong>{[r.name, r.role].filter(Boolean).join(" · ")}</strong>
        {many && (
          <span className="flex gap-2">
            <button type="button" aria-label="Previous review" onClick={() => go(-1)} className="size-12 cursor-pointer rounded-full border bg-transparent text-lg" style={{ borderColor: "currentColor", color: "inherit" }}>←</button>
            <button type="button" aria-label="Next review" onClick={() => go(1)} className="size-12 cursor-pointer rounded-full border-0 text-lg" style={{ background: "var(--an-bg)", color: "var(--an-tx)" }}>→</button>
          </span>
        )}
      </figcaption>
    </figure>
  );
}
