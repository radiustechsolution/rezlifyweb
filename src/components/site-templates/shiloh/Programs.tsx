"use client";

import { useState } from "react";
import { safeUrl } from "../anchor/helpers";

type Program = { day?: string; name?: string; time?: string; text?: string; photo?: string };

/** "Every week, together": pick a day to see what happens. */
export function Programs({ list, href, button }: { list: Program[]; href: string; button: string }) {
  const [open, setOpen] = useState(0);
  const sel = list[Math.min(open, list.length - 1)];
  if (!sel) return null;
  const photo = safeUrl(sel.photo);

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2 md:mb-6" role="tablist" aria-label="Days">
        {list.map((p, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === open}
            onClick={() => setOpen(i)}
            className="min-h-11 cursor-pointer rounded-full border-[1.5px] px-5 text-[15px] font-semibold transition-colors md:min-h-12 md:px-[26px]"
            style={i === open ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : { borderColor: "var(--an-line)", background: "transparent", color: "inherit" }}
          >
            {p.day}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-[7fr_5fr] md:gap-5">
        <div className="an-ph h-[260px] rounded-[24px] md:h-[420px] md:rounded-[32px]" role={photo ? undefined : "img"} aria-label={photo ? undefined : "Photo placeholder: this program"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" loading="lazy" /> : <span>Photo</span>}
        </div>
        <div key={open} className="sh-swap flex flex-col justify-center gap-4 rounded-[24px] border p-6 md:gap-[18px] md:rounded-[32px] md:p-10" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
          <span className="text-[13px] font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>THIS DAY</span>
          <h3 className="an-big m-0 text-[34px] leading-none md:text-5xl">{sel.name}</h3>
          <div className="text-xl font-semibold md:text-[22px]">{sel.time}</div>
          <p className="m-0 text-base leading-[1.6]" style={{ color: "var(--an-mu)" }}>{sel.text}</p>
          <a href={href} className="an-btn flex min-h-[52px] items-center self-start rounded-full px-6 font-bold no-underline" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>{button} ↗</a>
        </div>
      </div>
    </div>
  );
}
