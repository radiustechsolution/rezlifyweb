"use client";

import { useEffect, useRef, useState } from "react";

/** A sentence whose words light up one by one as it scrolls into view. Words between *stars* turn italic. */
export function LensStatement({ text, still, className }: { text: string; still?: boolean; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [p, setP] = useState(still ? 1 : 0);

  const words: { w: string; it: boolean }[] = [];
  text.split(/(\*[^*]+\*)/).forEach((chunk) => {
    const it = /^\*[^*]+\*$/.test(chunk);
    (it ? chunk.slice(1, -1) : chunk).split(/\s+/).filter(Boolean).forEach((w) => words.push({ w, it }));
  });

  useEffect(() => {
    if (still) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setP(Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (vh * 0.55 + r.height * 0.4))));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [still]);

  return (
    <p ref={ref} className={className}>
      {words.map((x, i) => (
        <span key={i} className={`ln-w ${x.it ? "ln-it" : ""}`} style={{ opacity: still || i / Math.max(words.length, 1) < p ? 1 : 0.18 }}>
          {x.w}{" "}
        </span>
      ))}
    </p>
  );
}

export type ListRow = { name: string; text: string; price: string; photo: string; href: string };

/** The "what I shoot" list: hover a row and its photo follows the mouse. */
export function LensList({ rows }: { rows: ListRow[] }) {
  const [at, setAt] = useState(-1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const shown = at >= 0 ? rows[at] : undefined;

  return (
    <>
      <div className="ln-list" onMouseMove={(e) => setPos({ x: e.clientX + 28, y: e.clientY - 150 })} onMouseLeave={() => setAt(-1)}>
        {rows.map((r, i) => (
          <a key={i} href={r.href} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(-1)} className="ln-row group flex items-start justify-between gap-4 border-b py-5 text-inherit no-underline md:py-6" style={{ borderColor: "rgba(255,255,255,.18)" }}>
            <span className="flex items-start gap-3">
              <span className="an-big text-[30px] leading-none md:text-[48px]">{r.name}</span>
              <sup className="ln-ui mt-1 text-[12px] opacity-60">[{String(i + 1).padStart(2, "0")}]</sup>
            </span>
            <span className="ln-ui ml-auto max-w-[140px] pt-2 text-right text-[13px] leading-[1.45] opacity-70 md:max-w-[260px] md:text-[14px]">{r.price || r.text}</span>
          </a>
        ))}
      </div>
      <div className={`ln-float ${shown?.photo ? "on" : ""}`} style={{ ["--x" as string]: `${pos.x}px`, ["--y" as string]: `${pos.y}px` }} aria-hidden="true">
        {shown?.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown.photo} alt="" />
        )}
      </div>
    </>
  );
}
