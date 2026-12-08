"use client";

import { useState } from "react";

/** Pick a gift amount, then go to the church's giving link. */
export function GiveAmounts({ amounts, href, button, note }: { amounts: string[]; href: string; button: string; note: string }) {
  const [open, setOpen] = useState(Math.min(1, amounts.length - 1));
  if (amounts.length === 0) return null;
  const chosen = amounts[Math.min(open, amounts.length - 1)];

  return (
    <div className="flex flex-col gap-4 rounded-[24px] border p-5 md:gap-[18px] md:rounded-[28px] md:p-7" style={{ background: "rgba(26,18,38,.45)", borderColor: "rgba(255,255,255,.22)" }}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Gift amount">
        {amounts.map((a, i) => (
          <button
            key={a}
            type="button"
            aria-pressed={i === open}
            onClick={() => setOpen(i)}
            className="min-h-12 cursor-pointer rounded-full border-0 px-5 text-base font-bold md:min-h-[52px] md:px-6"
            style={i === open ? { background: "#fff", color: "#1A1226" } : { background: "rgba(255,255,255,.12)", color: "#fff" }}
          >
            ₦{a}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between text-[15px]">
        <span className="opacity-80">Your gift</span>
        <strong className="an-big text-4xl md:text-[40px]">₦{chosen}</strong>
      </div>
      <a href={href} className="an-btn flex min-h-[58px] items-center justify-center rounded-[14px] text-base font-extrabold no-underline" style={{ background: "#fff", color: "#1A1226" }}>{button} ↗</a>
      {note && <span className="text-center text-[13px] opacity-75">{note}</span>}
    </div>
  );
}
