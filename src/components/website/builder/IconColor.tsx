"use client";

import { cn } from "@/lib/utils";

/** Calm colours to start from. The owner can still pick any colour. */
const SWATCHES = [
  { hex: "#2f6b4a", name: "Green" },
  { hex: "#1e3a5f", name: "Navy" },
  { hex: "#475569", name: "Slate" },
  { hex: "#6e3550", name: "Plum" },
  { hex: "#9a5b3c", name: "Clay" },
  { hex: "#1f2937", name: "Charcoal" },
];

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);

/** The colour of the icons in a section: one of a few calm colours, any colour of the owner's choice, or the design's own. */
export function IconColor({ content, busy, onSave }: { content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const value = isHex(content.iconColor) ? content.iconColor.toLowerCase() : "";
  const set = (hex: string) => {
    const rest = { ...content };
    if (hex) rest.iconColor = hex;
    else delete rest.iconColor;
    return onSave(rest);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} aria-pressed={!value} onClick={() => void set("")} className={cn("h-9 cursor-pointer rounded-full border px-3 text-[13px] font-semibold text-ink", !value ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}>
          Match my design
        </button>
        {SWATCHES.map((s) => (
          <button key={s.hex} type="button" disabled={busy} aria-label={s.name} aria-pressed={value === s.hex} title={s.name} onClick={() => void set(s.hex)} className={cn("size-9 cursor-pointer rounded-full border-2", value === s.hex ? "border-ink" : "border-transparent ring-1 ring-line-strong")} style={{ background: s.hex }} />
        ))}
      </div>
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="color" disabled={busy} value={value || "#2f6b4a"} onChange={(e) => void set(e.target.value)} className="size-9 cursor-pointer rounded-[8px] border border-line-strong bg-card p-0.5" aria-label="Pick any colour" />
        <span className="text-muted">Pick any colour</span>
      </label>
    </div>
  );
}
