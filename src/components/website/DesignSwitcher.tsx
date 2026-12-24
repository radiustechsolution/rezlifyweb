"use client";

import { useEffect, useState } from "react";
import { fetchTemplates, type MySite, type TemplateCatalogue, type TemplateInfo } from "@/lib/site-builder";

/** Change the website's design, or go back to the one before. Pick a kind of website first, then a design under it. The business details, products and orders always stay. */
export function DesignSwitcher({ site, busy, onSwitch, onUndo }: { site: MySite; busy: boolean; onSwitch: (key: string) => Promise<void>; onUndo: () => Promise<void> }) {
  const [catalogue, setCatalogue] = useState<TemplateCatalogue | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState("");

  useEffect(() => {
    let alive = true;
    fetchTemplates()
      .then((c) => alive && setCatalogue(c))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const designs = catalogue?.templates ?? [];
  // A design no longer offered to new websites still has its name and kind.
  const known = [...designs, ...(catalogue?.retired ?? [])];
  const current = known.find((d) => d.key === site.templateKey);
  const previous = known.find((d) => d.key === site.previousTemplateKey);
  const categories = catalogue?.categories ?? [];
  const category = picked || current?.category || categories[0] || "";
  const inKind = designs.filter((d) => d.category === category);
  const count = (c: string) => designs.filter((d) => d.category === c).length;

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
        {designs.length > 1 && (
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
        <div className="mt-3">
          <p className="text-[13px] font-semibold">1. Kind of website</p>
          <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Kind of website">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={c === category}
                onClick={() => setPicked(c)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold ${c === category ? "border-ink bg-ink text-white" : "border-line-strong bg-card hover:border-ink/40"}`}
              >
                {c}
                <span className={c === category ? "text-white/70" : "text-muted"}>{count(c)}</span>
              </button>
            ))}
          </div>

          <p className="mt-4 text-[13px] font-semibold">2. Pick a design</p>
          <ul className="mt-1.5 space-y-2">
            {inKind.map((d) => {
              const here = d.key === site.templateKey;
              return (
                <li key={d.key} className={`rounded-[12px] border bg-card p-3 ${here ? "border-ink/50" : "border-line"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">
                        {d.name}
                        {here && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">In use</span>}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted">{d.blurb}</p>
                    </div>
                    <span className="mt-0.5 size-4 shrink-0 rounded-full border border-line-strong" style={{ background: d.accent }} aria-hidden="true" />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <a href={`/template-preview/${d.key}/${site.mode}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold hover:border-ink/40">
                      Preview
                    </a>
                    {!here && (
                      <button type="button" disabled={busy} onClick={() => void choose(d)} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-3 text-[13px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
                        Switch to {d.name}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
