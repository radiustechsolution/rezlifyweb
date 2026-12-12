"use client";

import { useState } from "react";
import { safeUrl } from "../anchor/helpers";

export type Story = { name?: string; text?: string; role?: string; photo?: string };
export type Belief = { q?: string; a?: string };

const muted = { color: "var(--an-mu)" } as const;

function Who({ s, center }: { s: Story; center?: boolean }) {
  const url = safeUrl(s.photo);
  return (
    <div className={`flex items-center gap-3 text-sm ${center ? "justify-center" : ""}`} style={muted}>
      {url && (
        <span className="hr-pic size-11 flex-none rounded-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" loading="lazy" className="hr-img" />
        </span>
      )}
      <span><strong style={{ color: "var(--an-tx)" }}>{s.name}</strong>{s.role ? ` · ${s.role}` : ""}</span>
    </div>
  );
}

/** Testimonies: one big quote with arrows, or a wall of cards. */
export function StoriesLayout({ stories, layout }: { stories: Story[]; layout: string }) {
  const [at, setAt] = useState(0);
  if (stories.length === 0) return null;

  if (layout === "wall") {
    return (
      <div className="gap-5 [column-fill:balance] sm:columns-2 lg:columns-3">
        {stories.map((s, i) => (
          <figure key={i} className="hr-card an-rv m-0 mb-5 flex break-inside-avoid flex-col gap-4 p-6">
            <blockquote className="m-0 text-[17px] font-medium leading-[1.6]">{s.text}</blockquote>
            <figcaption><Who s={s} /></figcaption>
          </figure>
        ))}
      </div>
    );
  }

  const s = stories[Math.min(at, stories.length - 1)];
  const go = (step: number) => setAt((at + step + stories.length) % stories.length);
  return (
    <figure className="an-rv m-0 mx-auto flex max-w-[820px] flex-col items-center gap-6 text-center">
      <span className="font-serif text-[72px] leading-[.6]" style={{ color: "var(--hr-acc)" }} aria-hidden="true">“</span>
      <blockquote className="hr-h m-0 text-[clamp(22px,3.4vw,34px)] !leading-[1.3]" aria-live="polite">{s.text}</blockquote>
      <figcaption><Who s={s} center /></figcaption>
      {stories.length > 1 && (
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => go(-1)} aria-label="Previous story" className="hr-btn !min-h-[42px] !w-[42px] cursor-pointer !px-0">←</button>
          <span className="text-sm font-semibold tabular-nums" style={muted}>{at + 1} / {stories.length}</span>
          <button type="button" onClick={() => go(1)} aria-label="Next story" className="hr-btn !min-h-[42px] !w-[42px] cursor-pointer !px-0">→</button>
        </div>
      )}
    </figure>
  );
}

/** What we believe: numbered statements that open to read more. */
export function BeliefsLayout({ title, beliefs }: { title: string; beliefs: Belief[] }) {
  return (
    <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-14">
      <h2 className="hr-h an-rv mb-6 mt-0 text-[clamp(30px,4.4vw,40px)] md:mb-0">{title}</h2>
      <div>
        {beliefs.map((b, i) => (
          <details key={i} open={i === 0} className="hr-faq an-rv border-t py-1" style={{ borderColor: "var(--an-line)", ...(i === beliefs.length - 1 ? { borderBottom: "1px solid var(--an-line)" } : null) }}>
            <summary className="flex min-h-[64px] items-center gap-4 text-base font-bold md:text-[18px]">
              <span className="w-8 shrink-0 text-sm font-extrabold tabular-nums" style={{ color: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)" }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1">{b.q}</span>
              <span className="hr-plus flex size-8 flex-none items-center justify-center rounded-full text-xl" style={{ background: "var(--an-card2)" }} aria-hidden="true">+</span>
            </summary>
            <p className="m-0 max-w-[620px] pb-5 pl-12 text-base leading-[1.65]" style={muted}>{b.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
