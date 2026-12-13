"use client";

import { coverColours, type CoverSpec } from "@/lib/book-cover";
import type { BookBack } from "@/lib/sermon-books";
import { cn } from "@/lib/utils";

const small = "inline-flex h-9 items-center justify-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40";

/** Own colours, text size and the small heading for the back cover. Anything left alone follows the front cover. */
export function BackLook({ cover, back, onChange }: { cover: CoverSpec; back: BookBack; onChange: (patch: Partial<BookBack>) => void }) {
  const base = coverColours(cover);
  const own = (k: "bg" | "ink" | "accent" | "light") => (typeof back[k] === "string" && /^#[0-9a-f]{6}$/i.test(back[k] as string) ? (back[k] as string) : null);
  const fields = [["bg", "Background"], ["ink", "Text"], ["accent", "Highlight"], ["light", "Light panel"]] as const;
  const changed = fields.some(([k]) => own(k)) || (back.size ?? 100) !== 100 || Boolean(back.aboutLabel?.trim());
  return (
    <section className="space-y-3 rounded-[14px] border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Colours and text</h3>
        {changed && <button type="button" className={small} onClick={() => onChange({ bg: null, ink: null, accent: null, light: null, size: null, aboutLabel: null })}>Match the front</button>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {fields.map(([k, label]) => (
          <label key={k} className="block text-[12px] text-muted">
            {label}
            <input type="color" aria-label={`Back cover ${label.toLowerCase()}`} value={own(k) ?? base[k]} onChange={(e) => onChange({ [k]: e.target.value })} className={cn("mt-0.5 block h-10 w-full cursor-pointer rounded-[10px] border bg-card p-1", own(k) ? "border-ink" : "border-line-strong")} />
            <span className="mt-0.5 block text-[11px]">{own(k) ? "Your colour" : "Same as the front"}</span>
          </label>
        ))}
      </div>
      <label className="grid grid-cols-[110px_1fr_44px] items-center gap-2 text-[13px]">
        <span className="text-muted">Text size</span>
        <input type="range" min={80} max={125} step={5} value={back.size ?? 100} aria-label="Back cover text size" onChange={(e) => onChange({ size: Number(e.target.value) })} className="w-full accent-brand-500" />
        <span className="text-right tabular-nums text-muted">{back.size ?? 100}%</span>
      </label>
      <label className="block text-[12px] text-muted">Small heading above the author's words
        <input aria-label="Heading above the bio" className="mt-0.5 block h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] text-ink" value={back.aboutLabel ?? ""} maxLength={30} placeholder="About the author" onChange={(e) => onChange({ aboutLabel: e.target.value })} />
      </label>
    </section>
  );
}
