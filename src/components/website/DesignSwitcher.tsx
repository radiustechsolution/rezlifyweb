"use client";

import { useEffect, useState } from "react";
import { fetchTemplates, type MySite, type TemplateInfo } from "@/lib/site-builder";

/** Change the website's design, or go back to the one before. The business details, products and orders always stay. */
export function DesignSwitcher({ site, busy, onSwitch, onUndo }: { site: MySite; busy: boolean; onSwitch: (key: string) => Promise<void>; onUndo: () => Promise<void> }) {
  const [designs, setDesigns] = useState<TemplateInfo[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchTemplates()
      .then((c) => alive && setDesigns(c.templates))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const current = designs.find((d) => d.key === site.templateKey);
  const others = designs.filter((d) => d.key !== site.templateKey);
  const previous = designs.find((d) => d.key === site.previousTemplateKey);

  async function choose(design: TemplateInfo) {
    const ok = window.confirm(
      `Switch to ${design.name}?\n\nThe words, photos and settings you wrote come with you. Any starter words you never changed become ${design.name}'s own, and parts ${design.name} has no place for are left out. Your business name, contact details, logo, social links, products and orders stay.\n\nYour current design is saved, so you can go back any time. Your live website doesn't change until you publish.`,
    );
    if (!ok) return;
    setOpen(false);
    await onSwitch(design.key);
  }

  return (
    <div>
      <p className="text-sm font-semibold">Design</p>
      <p className="text-[13px] text-muted">{current ? `${current.name} · ${current.category}` : "Your design"}</p>

      <div className="mt-2 flex flex-wrap gap-2">
        {others.length > 0 && (
          <button type="button" disabled={busy} onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold hover:border-ink/40 disabled:opacity-50">
            Change design
          </button>
        )}
        {site.previousTemplateKey && (
          <button type="button" disabled={busy} onClick={() => void onUndo()} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold hover:border-ink/40 disabled:opacity-50">
            Go back to {previous?.name ?? "the earlier design"}
          </button>
        )}
      </div>

      {open && (
        <ul className="mt-3 space-y-2">
          {others.map((d) => (
            <li key={d.key} className="rounded-[12px] border border-line bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{d.name} <span className="font-normal text-muted">· {d.category}</span></p>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted">{d.blurb}</p>
                </div>
                <span className="mt-0.5 size-4 shrink-0 rounded-full border border-line-strong" style={{ background: d.accent }} aria-hidden="true" />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`/template-preview/${d.key}/${site.mode}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold hover:border-ink/40">
                  Preview
                </a>
                <button type="button" disabled={busy} onClick={() => void choose(d)} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-3 text-[13px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
                  Switch to {d.name}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
