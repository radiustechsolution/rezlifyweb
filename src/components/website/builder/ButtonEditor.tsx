"use client";

import { useState } from "react";
import { BUTTON_LOOKS, buttonKeys, type ButtonLook } from "../../site-templates/shared/btn";
import type { ButtonSpec } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { IconPicker } from "../ListEditor";
import { LinkChooser, type PageChoice } from "../LinkChooser";
import { fieldClass } from "./Group";

type Content = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** One button: its words, where it goes, an icon before the words, and whether it is filled, outlined or plain. */
function OneButton({ spec, content, busy, pages, onSave }: { spec: ButtonSpec; content: Content; busy: boolean; pages: PageChoice[]; onSave: (content: Content) => Promise<void> }) {
  const keys = buttonKeys(spec.key);
  const [draft, setDraft] = useState<string | null>(null);
  const words = draft ?? str(content[keys.label]);
  const look = (["filled", "outline", "plain"].includes(str(content[keys.style])) ? str(content[keys.style]) : spec.look) as ButtonLook;

  // An empty setting is removed, so the button goes back to its usual.
  const set = (changes: Record<string, string>) => {
    const next: Content = { ...content };
    for (const [k, v] of Object.entries(changes)) {
      if (v) next[k] = v;
      else delete next[k];
    }
    return onSave(next);
  };

  return (
    <div className="space-y-2.5 rounded-[12px] border border-line bg-paper p-2.5">
      <p className="m-0 text-[12px] font-bold uppercase tracking-wide text-muted">{spec.title}</p>
      <label className="block">
        <span className="text-[12px] text-muted">Words on the button</span>
        <input className={cn(fieldClass, "mt-0.5")} value={words} disabled={busy} maxLength={40} onChange={(e) => setDraft(e.target.value)} onBlur={() => draft !== null && draft !== str(content[keys.label]) && void set({ [keys.label]: draft.trim() })} />
      </label>
      <LinkChooser key={str(content[keys.link])} label="Where it goes" value={str(content[keys.link])} busy={busy} pages={pages} usual={spec.usual} onPick={(v) => void set({ [keys.link]: v })} />
      <IconPicker label="Icon before the words" value={str(content[keys.icon])} busy={busy} onPick={(v) => void set({ [keys.icon]: v })} />
      <div>
        <span className="text-[12px] text-muted">Look</span>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {BUTTON_LOOKS.map((l) => (
            <button key={l.key} type="button" disabled={busy} aria-pressed={look === l.key} onClick={() => void set({ [keys.style]: l.key === spec.look ? "" : l.key })} className={cn("h-9 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold text-ink", look === l.key ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The buttons of a section, each with the full set of choices. */
export function ButtonEditor({ specs, content, busy, pages, onSave }: { specs: ButtonSpec[]; content: Content; busy: boolean; pages: PageChoice[]; onSave: (content: Content) => Promise<void> }) {
  return (
    <div className="space-y-3">
      {specs.map((spec) => <OneButton key={spec.key} spec={spec} content={content} busy={busy} pages={pages} onSave={onSave} />)}
    </div>
  );
}
