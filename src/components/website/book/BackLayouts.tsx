"use client";

import type { CoverSpec } from "@/lib/book-cover";
import type { BackLayoutKey, BookBack } from "@/lib/sermon-books";
import { cn } from "@/lib/utils";
import { BACK_LAYOUTS, BackCover, backLayoutOf } from "./BackCover";

const SAMPLE = {
  blurb: "A plain, honest look at grace, and what it asks of us each day.",
  bio: "The author writes and teaches, and lives and works near home.",
  church: "Your publisher or organisation",
  link: "www.example.com",
  quote: "A book that stayed with me for weeks.",
  quoteBy: "A reader",
};

/** The back cover designs, each drawn small with the author's own words (or a sample until they have some). */
export function BackLayoutPicker({ cover, back, onPick }: { cover: CoverSpec; back: BookBack; onPick: (key: BackLayoutKey) => void }) {
  const current = back.layout ?? "auto";
  const matched = backLayoutOf(cover, { ...back, layout: "auto" });
  const filled: BookBack = {
    ...back,
    blurb: back.blurb || SAMPLE.blurb,
    bio: back.bio || SAMPLE.bio,
    church: back.church || SAMPLE.church,
    link: back.link || SAMPLE.link,
    quote: back.quote || SAMPLE.quote,
    quoteBy: back.quoteBy || SAMPLE.quoteBy,
  };
  const options: { key: BackLayoutKey; label: string; note: string; shown: Exclude<BackLayoutKey, "auto"> }[] = [
    { key: "auto", label: "Match the front", note: "Picks the back that goes with your cover", shown: matched },
    ...BACK_LAYOUTS.map((l) => ({ key: l.key as BackLayoutKey, label: l.label, note: l.note, shown: l.key })),
  ];
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 text-[13px] font-bold">Back cover design</legend>
      <div role="radiogroup" aria-label="Back cover design" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {options.map((o) => (
          <button key={o.key} type="button" role="radio" aria-checked={current === o.key} onClick={() => onPick(o.key)} className={cn("rounded-[12px] border-2 p-1.5 text-left", current === o.key ? "border-brand-500 bg-brand-500/10" : "border-line hover:bg-sand")}>
            <span aria-hidden="true" className="block overflow-hidden rounded-[6px] border border-line">
              <BackCover spec={cover} back={{ ...filled, layout: o.shown }} className="block w-full" />
            </span>
            <span className="mt-1 block text-[12px] font-bold">{o.label}</span>
            <span className="block text-[11px] leading-tight text-muted">{o.key === "auto" ? `Now: ${BACK_LAYOUTS.find((l) => l.key === matched)?.label}` : o.note}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
