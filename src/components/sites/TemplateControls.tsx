"use client";

import { useState } from "react";
import { DESIGN_NAMES, isTemplate, TEMPLATES, type SvcTemplate } from "@/components/svc/templates";
import type { SiteContent, SiteOptions, SiteSection } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * Builder controls for the section library: picking a template, each section's design (and the
 * top of the page's), and the content only templates show: trust badges, steps and areas.
 */

const label = "mb-1.5 block text-sm font-semibold";
const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";

/** Sections a template turns on when it's picked (the owner can switch them off again). */
const TEMPLATE_ON: SiteSection[] = ["steps", "areas", "request"];

/** The page's sections in the template's order, keeping the owner's on/off and designs. */
export function applyTemplate(draft: SiteContent, t: SvcTemplate | null): Partial<SiteContent> {
  if (!t) return { template: null, heroDesign: null };
  const order = TEMPLATES[t].order;
  const rank = (k: SiteSection) => {
    const i = order.indexOf(k);
    return i === -1 ? order.length : i;
  };
  const sections = [...draft.sections]
    .sort((a, b) => rank(a.key) - rank(b.key))
    // A new template's own designs: forget the ones picked for the last template.
    .map((s) => ({ key: s.key, on: TEMPLATE_ON.includes(s.key) && !draft.template ? true : s.on }));
  return { template: t, heroDesign: null, sections };
}

function Swatch({ t }: { t: SvcTemplate }) {
  const p = TEMPLATES[t].palette;
  return (
    <span className="relative flex h-14 w-20 shrink-0 flex-col overflow-hidden rounded-lg ring-1 ring-line" style={{ background: p.bg }}>
      {t === "svc-bold" ? (
        <span className="flex flex-1 flex-col justify-end gap-1 p-1.5" style={{ background: p.dark }}>
          <span className="h-1.5 w-10 rounded-[1px] bg-white" />
          <span className="h-1.5 w-7 rounded-[1px] bg-white/80" />
          <span className="mt-0.5 h-2 w-5 rounded-[1px] bg-[var(--swatch)]" />
        </span>
      ) : t === "svc-booking" ? (
        <>
          <span className="h-7 w-full" style={{ background: `linear-gradient(100deg, ${p.dark}, var(--swatch))` }} />
          <span className="absolute bottom-1.5 right-1.5 h-8 w-7 rounded bg-white shadow ring-1 ring-black/5" />
        </>
      ) : (
        <span className="flex flex-1 flex-col items-center justify-center gap-1 bg-[linear-gradient(#e7ece9_1px,transparent_1px),linear-gradient(90deg,#e7ece9_1px,transparent_1px)] bg-[size:8px_8px]">
          <span className="h-1.5 w-12 rounded-full bg-[#0B1B13]" />
          <span className="h-2.5 w-8 rounded-full bg-[var(--swatch)]" />
        </span>
      )}
    </span>
  );
}

export function TemplatePicker({ draft, options, accent, onPick }: { draft: SiteContent; options: SiteOptions; accent: string; onPick: (t: SvcTemplate | null) => void }) {
  // The Services ones (shop templates have their own picker).
  const list = (options.templates ?? (Object.keys(TEMPLATES) as SvcTemplate[])).filter(isTemplate);
  const current = draft.template ?? null;
  return (
    <div>
      <span className={label}>Template</span>
      <div className="grid gap-2" style={{ ["--swatch" as string]: accent }}>
        {list.map((t) => {
          const spec = TEMPLATES[t];
          const on = current === t;
          return (
            <button key={t} type="button" onClick={() => !on && onPick(t)} className={cn("flex items-center gap-3 rounded-xl border p-2.5 text-left", on ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
              <Swatch t={t} />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-bold">
                  {spec.title}
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-brand-700">New</span>
                </span>
                <span className="block text-xs text-muted">{spec.text}</span>
                <span className="mt-0.5 block text-[11px] text-muted/80">Good for: {spec.bestFor}</span>
              </span>
            </button>
          );
        })}
        <button type="button" onClick={() => current && onPick(null)} className={cn("rounded-xl border px-3 py-2.5 text-left text-sm", current === null ? "border-ink bg-sand font-bold" : "border-line text-muted hover:border-ink/30")}>
          Classic looks
          <span className="block text-xs font-normal text-muted">Professional, Bold or Friendly, as before.</span>
        </button>
      </div>
    </div>
  );
}

/** Which design a section (or the top of the page) is drawn in. */
export function DesignPicker({ draft, options, k, onChange }: { draft: SiteContent; options: SiteOptions; k: string; onChange: (design: string | null) => void }) {
  const t = isTemplate(draft.template) ? draft.template : null;
  const designs = options.sectionDesigns?.[k];
  if (!t || !TEMPLATES[t] || !designs?.length) return null;
  const spec = TEMPLATES[t];
  const own = k === "top" ? spec.hero : (spec.designs[k as SiteSection] ?? null);
  const current = (k === "top" ? draft.heroDesign : draft.sections.find((s) => s.key === k)?.design) ?? own;
  return (
    <div>
      <span className={label}>Design</span>
      <div className="flex flex-wrap gap-1.5">
        {designs.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={current === d}
            onClick={() => onChange(d === own ? null : d)}
            className={cn("rounded-lg border px-3 py-2 text-[13px] font-semibold", current === d ? "border-ink bg-ink text-white" : "border-line hover:border-ink/30")}
          >
            {DESIGN_NAMES[d] ?? d}
            {d === own ? <span className={cn("ml-1 text-[11px] font-medium", current === d ? "text-white/70" : "text-muted")}>(template)</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The next design for a section, for the preview's "Design" button. */
export function nextDesign(draft: SiteContent, options: SiteOptions, k: string): { design: string | null; name: string } | null {
  const t = isTemplate(draft.template) ? draft.template : null;
  const designs = options.sectionDesigns?.[k];
  if (!t || !TEMPLATES[t] || !designs || designs.length < 2) return null;
  const spec = TEMPLATES[t];
  const own = k === "top" ? spec.hero : (spec.designs[k as SiteSection] ?? designs[0]);
  const current = (k === "top" ? draft.heroDesign : draft.sections.find((s) => s.key === k)?.design) ?? own;
  const next = designs[(designs.indexOf(current) + 1) % designs.length];
  return { design: next === own ? null : next, name: DESIGN_NAMES[next] ?? next };
}

/** A short list of words: badges or areas. */
function Chips({ value, max, maxLength, placeholder, onChange }: { value: string[]; max: number; maxLength: number; placeholder: string; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");
  function add() {
    const v = text.trim();
    if (!v || value.includes(v) || value.length >= max) return;
    onChange([...value, v]);
    setText("");
  }
  return (
    <div>
      {value.length ? (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-sand py-1 pl-3 pr-1 text-[13px] font-semibold">
              {v}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`} className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-white hover:text-ink">
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
      {value.length < max ? (
        <div className="flex gap-2">
          <input
            value={text}
            maxLength={maxLength}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={placeholder}
            className={field}
          />
          <button type="button" onClick={add} className="h-11 shrink-0 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white">
            Add
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted">That&apos;s the most you can add.</p>
      )}
    </div>
  );
}

export function BadgesEditor({ draft, options, onChange }: { draft: SiteContent; options: SiteOptions; onChange: (badges: string[]) => void }) {
  return (
    <div>
      <span className={label}>Trust badges</span>
      <p className="-mt-1 mb-2 text-xs text-muted">Short lines under the top of the page. Leave empty to use what Rezlify knows (verified, CAC, reviews).</p>
      <Chips value={draft.badges ?? []} max={options.limits.badges ?? 6} maxLength={40} placeholder="e.g. Licensed and insured" onChange={onChange} />
    </div>
  );
}

export function AreasEditor({ draft, options, onChange }: { draft: SiteContent; options: SiteOptions; onChange: (areas: string[]) => void }) {
  return (
    <div>
      <p className="-mt-1 mb-2 text-xs text-muted">Towns or neighbourhoods you cover. Your working hours come from Contact.</p>
      <Chips value={draft.areas ?? []} max={options.limits.areas ?? 24} maxLength={40} placeholder="e.g. Lekki Phase 1" onChange={onChange} />
    </div>
  );
}

export function StepsEditor({ draft, options, onChange }: { draft: SiteContent; options: SiteOptions; onChange: (steps: NonNullable<SiteContent["steps"]>) => void }) {
  const steps = draft.steps ?? [];
  const max = options.limits.steps ?? 4;
  return (
    <div>
      <p className="-mt-1 mb-2 text-xs text-muted">How booking you works, in 2 to 4 steps.</p>
      {steps.map((s, i) => (
        <div key={i} className="mb-3 space-y-2 rounded-xl border border-line p-3">
          <span className="text-xs font-bold text-muted">Step {i + 1}</span>
          <input value={s.title} maxLength={40} onChange={(e) => onChange(steps.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="e.g. Tell us what you need" className={field} />
          <input value={s.text ?? ""} maxLength={160} onChange={(e) => onChange(steps.map((x, j) => (j === i ? { ...x, text: e.target.value || null } : x)))} placeholder="A short line (optional)" className={field} />
          <button type="button" onClick={() => onChange(steps.filter((_, j) => j !== i))} className="text-sm font-semibold text-danger-600">
            Remove
          </button>
        </div>
      ))}
      {steps.length < max ? (
        <button type="button" onClick={() => onChange([...steps, { title: "", text: null }])} className="text-sm font-semibold text-brand-700">
          + Add a step
        </button>
      ) : null}
      {!steps.length ? (
        <button
          type="button"
          onClick={() =>
            onChange([
              { title: "Tell us what you need", text: "Send a request or a WhatsApp message." },
              { title: "Get a fixed quote", text: "We reply with a price and a time that suits you." },
              { title: "We get it done", text: "Pay safely through Rezlify. The money is released when you're happy." },
            ])
          }
          className="ml-4 text-sm font-semibold text-muted underline underline-offset-4"
        >
          Use 3 ready-made steps
        </button>
      ) : null}
    </div>
  );
}

/**
 * The facts under the top of the page (rating, verified, payment protected): the owner can hide
 * them, not reword them. Stored as hidden words (null) so they come back with one tick.
 */
export function TrustToggles({ draft, onChange }: { draft: SiteContent; onChange: (texts: Record<string, string | null>) => void }) {
  const texts = draft.texts ?? {};
  const items = [
    { k: "rating", label: "Your rating and number of reviews" },
    { k: "verified", label: "Verified on Rezlify" },
    { k: "payment", label: "Payment protected by Rezlify (only while bookings go through Rezlify)" },
  ];
  return (
    <div>
      <span className={label}>Under the buttons</span>
      <div className="space-y-1.5">
        {items.map((it) => {
          const key = `trust/${it.k}`;
          const shown = !(Object.prototype.hasOwnProperty.call(texts, key) && texts[key] === null);
          return (
            <label key={it.k} className="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={shown}
                onChange={(e) => {
                  const next = { ...texts };
                  if (e.target.checked) delete next[key];
                  else next[key] = null;
                  onChange(next);
                }}
                className="h-4 w-4 accent-[var(--color-ink)]"
              />
              {it.label}
            </label>
          );
        })}
      </div>
    </div>
  );
}

/** Puts a part's words back to the template's (only shown when some were changed or hidden). */
export function ResetWords({ draft, prefixes, onChange }: { draft: SiteContent; prefixes: string[]; onChange: (texts: Record<string, string | null>) => void }) {
  const texts = draft.texts ?? {};
  // Hidden trust facts have their own ticks.
  const mine = Object.keys(texts).filter((k) => prefixes.some((p) => k.startsWith(`${p}/`)) && !k.startsWith("trust/"));
  if (!draft.template || !mine.length) return null;
  return (
    <button
      type="button"
      onClick={() => {
        const next = { ...texts };
        mine.forEach((k) => delete next[k]);
        onChange(next);
      }}
      className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
    >
      Put back the template&apos;s words here ({mine.length} changed)
    </button>
  );
}
