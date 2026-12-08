"use client";

import { useState } from "react";

/** "Find your people": tap a group to see what it is about. */
export function Groups({ groups, joinLabel, joinHref, photo }: { groups: { name: string; text: string }[]; joinLabel: string; joinHref: string; photo: React.ReactNode }) {
  const [open, setOpen] = useState(0);
  const group = groups[Math.min(open, groups.length - 1)];
  if (!group) return null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 md:mb-6" role="tablist" aria-label="Groups">
        {groups.map((g, i) => (
          <button
            key={`${g.name}-${i}`}
            type="button"
            role="tab"
            aria-selected={i === open}
            onClick={() => setOpen(i)}
            className="min-h-[42px] cursor-pointer rounded-full border-[1.5px] px-4 text-[15px] font-semibold transition-colors md:min-h-12 md:px-6"
            style={i === open ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : { borderColor: "var(--an-line)" }}
          >
            {g.name}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-[6fr_5fr] md:gap-5">
        <div className="h-60 overflow-hidden rounded-[20px] md:h-[460px] md:rounded-[32px]">{photo}</div>
        <div className="flex flex-col justify-center gap-3 rounded-[20px] border p-[22px] md:gap-[18px] md:rounded-[32px] md:p-10" style={{ background: "var(--an-card)", borderColor: "var(--an-line)" }}>
          <span className="text-[13px] font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>GROUP</span>
          <h3 className="an-big m-0 text-[44px] leading-[.95] md:text-[84px]">{group.name}</h3>
          <p className="m-0 text-base leading-[1.6]" style={{ color: "var(--an-mu)" }}>{group.text}</p>
          <div>
            <a href={joinHref} className="an-btn inline-flex min-h-[52px] items-center rounded-full px-6 font-bold no-underline" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
              {joinLabel} ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
