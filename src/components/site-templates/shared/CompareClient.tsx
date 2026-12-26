"use client";

import { useState } from "react";

type Pair = { before: string; after: string; name: string };

const Tag = ({ words, side }: { words: string; side: "left" | "right" }) => (
  <span className={`anx-badge pointer-events-none absolute top-3 px-3 py-1.5 text-[12px] font-bold ${side === "left" ? "left-3" : "right-3"}`}>{words}</span>
);

/** One picture over the other, with a line to drag between them. The line is a real slider, so keys work too. */
export function CompareSlider({ before, after, name }: Pair) {
  const [at, setAt] = useState(50);
  return (
    <div className="anx-round anx-cmp relative aspect-[4/3] w-full select-none overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={`${name}, after`} loading="lazy" className="absolute inset-0 size-full object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before} alt={`${name}, before`} loading="lazy" className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} />
      <Tag words="Before" side="left" />
      <Tag words="After" side="right" />
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={`${name}: slide between before and after`} className="absolute inset-0 z-10 m-0 size-full cursor-ew-resize opacity-0" />
      <span aria-hidden="true" className="anx-handle pointer-events-none absolute inset-y-0" style={{ left: `${at}%` }}>
        <span>‹ ›</span>
      </span>
    </div>
  );
}

/** One picture at a time, with two buttons. */
export function CompareSwitch({ before, after, name }: Pair) {
  const [now, setNow] = useState<"before" | "after">("after");
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="anx-round relative aspect-[4/3] w-full overflow-hidden">
        {(["before", "after"] as const).map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={k === "before" ? before : after} alt={now === k ? `${name}, ${k}` : ""} loading="lazy" className="absolute inset-0 size-full object-cover transition-opacity duration-500" style={{ opacity: now === k ? 1 : 0 }} />
        ))}
      </div>
      <div className="flex gap-2">
        {(["before", "after"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={now === k} onClick={() => setNow(k)} className="anx-btn anx-chip cursor-pointer px-6 py-2.5 text-[14px] font-bold capitalize">
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
