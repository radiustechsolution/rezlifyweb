"use client";

import { useState } from "react";
import { safeUrl } from "../anchor/helpers";
import { Words } from "./Words";

export type Team = { name?: string; text?: string; photo?: string };

const muted = { color: "var(--an-mu)" } as const;
const tone = (i: number) => (i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)");

function Cover({ src, label, className, eager }: { src: unknown; label: string; className?: string; eager?: boolean }) {
  const url = safeUrl(src);
  return (
    <div className={`hr-pic ${className ?? ""}`} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${label}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" loading={eager ? "eager" : "lazy"} className="hr-img" /> : <span>Photo</span>}
    </div>
  );
}

/** The other looks of Get involved: tabs with one big photo, two by two tiles with words over photos, and a plain list. */
export function InvolvedLayout({ teams, layout, visit }: { teams: Team[]; layout: string; visit: string }) {
  const [at, setAt] = useState(0);

  if (layout === "tabs") {
    const t = teams[Math.min(at, teams.length - 1)];
    if (!t) return null;
    return (
      <div className="an-rv">
        <div role="tablist" aria-label="Teams" className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {teams.map((g, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)} className="hr-btn shrink-0 cursor-pointer !min-h-[42px] !px-5" style={i === at ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : undefined}>
              {g.name}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
          <Cover src={t.photo} label={t.name ?? "team"} className="h-[260px] rounded-[24px] md:h-[400px]" />
          <div>
            <div className="hr-h text-[clamp(26px,3.6vw,36px)]"><Words c={t} k="name" /></div>
            {t.text && <p className="mb-0 mt-4 text-base leading-[1.7]" style={muted}><Words c={t} k="text" /></p>}
            <a href={visit} className="hr-btn mt-6">Get involved</a>
          </div>
        </div>
      </div>
    );
  }

  if (layout === "quad") {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5">
        {teams.map((g, i) => (
          <a key={i} href={visit} className="hr-onp hr-lift an-rv relative flex min-h-[220px] items-end overflow-hidden rounded-[22px] no-underline md:min-h-[280px]" style={{ background: "var(--an-card2)", color: "#f4f5f8" }}>
            <div className="absolute inset-0"><Cover src={g.photo} label={g.name ?? "team"} className="size-full" eager /></div>
            <div aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(8,9,12,.82) 0%, rgba(8,9,12,.10) 65%)" }} />
            <div className="relative p-6">
              <div className="text-xl font-extrabold md:text-2xl"><Words c={g} k="name" /></div>
              {g.text && <div className="mt-1 max-w-[380px] text-sm leading-[1.5]" style={{ color: "rgba(244,245,248,.82)" }}><Words c={g} k="text" /></div>}
            </div>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[820px]">
      {teams.map((g, i) => (
        <a key={i} href={visit} className="an-rv group flex items-center gap-4 border-t py-5 text-inherit no-underline md:py-6" style={{ borderColor: "var(--an-line)", ...(i === teams.length - 1 ? { borderBottom: "1px solid var(--an-line)" } : null) }}>
          <span className="w-8 shrink-0 text-sm font-extrabold tabular-nums" style={{ color: tone(i) }}>{String(i + 1).padStart(2, "0")}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold leading-[1.25] md:text-xl"><Words c={g} k="name" /></span>
            {g.text && <span className="mt-1 block text-[15px] leading-[1.5]" style={muted}><Words c={g} k="text" /></span>}
          </span>
          <span aria-hidden="true" className="shrink-0 text-xl" style={{ color: tone(i) }}>→</span>
        </a>
      ))}
    </div>
  );
}
