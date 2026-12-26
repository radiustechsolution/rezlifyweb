"use client";

import { useState } from "react";

/** Buttons that show the projects of one kind. The cards are drawn by the page and only hidden here. */
export function ProjectFilter({ kinds, cards }: { kinds: string[]; cards: { kind: string; node: React.ReactNode }[] }) {
  const [kind, setKind] = useState("");
  return (
    <>
      {kinds.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2 md:mb-7">
          {["", ...kinds].map((k) => (
            <button key={k || "all"} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className="anx-btn anx-chip cursor-pointer px-4 py-2.5 text-[14px] font-bold">
              {k || "All"}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 md:gap-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 270px), 1fr))" }}>
        {cards.map((card, i) => (
          <div key={i} hidden={kind !== "" && card.kind !== kind} className="flex">
            {card.node}
          </div>
        ))}
      </div>
    </>
  );
}
