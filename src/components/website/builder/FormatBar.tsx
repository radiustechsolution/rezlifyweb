"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { FONTS, SIZES, SWATCHES } from "@/lib/rich";
import { applyFormat, clearFormat, endEditing, holdEditing, toggleBold, toggleItalic, toggleUnderline, type FormatState } from "./previewBridge";

type Menu = "font" | "size" | "color" | null;

const button = "flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-line bg-card px-2 text-[13px] font-semibold text-ink hover:border-ink/40";

/**
 * The bar that appears while words are being typed over: highlight some words (or leave the cursor in them to change all of them),
 * then pick a font, size, weight, colour. It never takes the cursor away from the words.
 */
export function FormatBar({ state }: { state: FormatState }) {
  const [menu, setMenu] = useState<Menu>(null);
  // Pressing the bar must not end the typing: keep the cursor where it is.
  const keep = { onMouseDown: (e: React.MouseEvent) => { e.preventDefault(); holdEditing(); }, onTouchStart: () => holdEditing() };
  const bold = typeof state.w === "number" && state.w >= 700;
  const font = state.f === "mixed" ? "Mixed" : FONTS.find((f) => f.key === (state.f ?? null))?.label ?? "Design font";
  const size = state.s === "mixed" ? "Mixed" : SIZES.find((s) => s.key === (state.s ?? null))?.label ?? "Normal";
  const color = typeof state.c === "string" && state.c !== "mixed" ? state.c : null;

  function pick(patch: Parameters<typeof applyFormat>[0]) {
    applyFormat(patch);
    setMenu(null);
  }

  return (
    <div role="toolbar" aria-label="Format words" data-format-bar className="relative z-20 border-b border-line bg-card px-2 py-1.5" {...keep}>
      <div className="flex items-center gap-1.5 overflow-x-auto">
        <button type="button" className={cn(button, "min-w-[120px] justify-between gap-1")} aria-haspopup="listbox" aria-expanded={menu === "font"} onClick={() => setMenu(menu === "font" ? null : "font")}>
          <span className="truncate">{font}</span><span aria-hidden="true">▾</span>
        </button>
        <button type="button" className={cn(button, "min-w-[104px] justify-between gap-1")} aria-haspopup="listbox" aria-expanded={menu === "size"} onClick={() => setMenu(menu === "size" ? null : "size")}>
          <span className="truncate">{size}</span><span aria-hidden="true">▾</span>
        </button>
        <button type="button" aria-label="Bold" aria-pressed={bold} className={cn(button, bold && "!border-ink !bg-ink !text-card")} onClick={toggleBold}><b>B</b></button>
        <button type="button" aria-label="Italic" aria-pressed={state.i === true} className={cn(button, state.i === true && "!border-ink !bg-ink !text-card")} onClick={toggleItalic}><i>I</i></button>
        <button type="button" aria-label="Underline" aria-pressed={state.u === true} className={cn(button, state.u === true && "!border-ink !bg-ink !text-card")} onClick={toggleUnderline}><span className="underline">U</span></button>
        <button type="button" aria-label="Colour" aria-haspopup="true" aria-expanded={menu === "color"} className={cn(button, "gap-1.5")} onClick={() => setMenu(menu === "color" ? null : "color")}>
          <span aria-hidden="true" className="size-4 rounded-full border border-line-strong" style={{ background: color ?? "conic-gradient(#dc2626,#b45309,#15803d,#4f6ef7,#7c3aed,#dc2626)" }} />
          <span>Colour</span>
        </button>
        <button type="button" className={button} onClick={clearFormat}>Clear</button>
        <button type="button" className={cn(button, "ml-auto !bg-ink !text-card")} onClick={endEditing}>Done</button>
      </div>

      {menu === "font" && (
        <ul role="listbox" aria-label="Font" className="absolute left-2 top-full z-30 m-0 mt-1 w-56 list-none rounded-[12px] border border-line bg-card p-1 shadow-lift">
          {FONTS.map((f) => (
            <li key={f.label}>
              <button type="button" role="option" aria-selected={(state.f ?? null) === f.key} className="block w-full cursor-pointer rounded-[8px] border-0 bg-transparent px-3 py-2 text-left text-[14px] text-ink hover:bg-sand" onClick={() => pick({ f: f.key })}>{f.label}</button>
            </li>
          ))}
        </ul>
      )}
      {menu === "size" && (
        <ul role="listbox" aria-label="Size" className="absolute left-2 top-full z-30 m-0 ml-[130px] mt-1 w-44 list-none rounded-[12px] border border-line bg-card p-1 shadow-lift">
          {SIZES.map((s) => (
            <li key={s.label}>
              <button type="button" role="option" aria-selected={(state.s ?? null) === s.key} className="block w-full cursor-pointer rounded-[8px] border-0 bg-transparent px-3 py-2 text-left text-[14px] text-ink hover:bg-sand" onClick={() => pick({ s: s.key })}>{s.label}</button>
            </li>
          ))}
        </ul>
      )}
      {menu === "color" && (
        <div className="absolute left-2 top-full z-30 mt-1 w-[248px] rounded-[12px] border border-line bg-card p-3 shadow-lift">
          <div className="flex flex-wrap gap-2">
            {SWATCHES.map((c) => (
              <button key={c} type="button" aria-label={`Colour ${c}`} className={cn("size-8 cursor-pointer rounded-full border border-line-strong", color === c && "ring-2 ring-ink ring-offset-2 ring-offset-card")} style={{ background: c }} onClick={() => pick({ c })} />
            ))}
          </div>
          <label className="mt-3 flex items-center gap-2 text-[13px] text-muted">
            Any colour
            <input type="color" value={color ?? "#111827"} className="h-8 w-12 cursor-pointer rounded border border-line bg-transparent p-0" onChange={(e) => applyFormat({ c: e.target.value })} />
          </label>
          <button type="button" className="mt-3 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-ink underline underline-offset-2" onClick={() => pick({ c: null })}>Use the design colour</button>
        </div>
      )}
    </div>
  );
}
