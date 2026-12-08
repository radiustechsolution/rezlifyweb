"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_LOGO, drawLogo, LOGO_FONTS, LOGO_ICONS, LOGO_PALETTES, LOGO_SHAPES, logoFile, type LogoLayout, type LogoSpec } from "@/lib/logo";
import { uploadSitePhoto } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { fieldClass } from "./Group";
import { Ico } from "./icons";

const LAYOUTS: { key: LogoLayout; label: string }[] = [
  { key: "side", label: "Icon and name" },
  { key: "stacked", label: "Stacked" },
  { key: "icon", label: "Icon only" },
];

/** A window to make a simple logo: pick an icon, a shape, colours and a font. Saves as a picture. */
export function LogoBuilder({ title, hasLogo, onSave, onRemove, onClose }: { title: string; hasLogo: boolean; onSave: (url: string) => Promise<void>; onRemove: () => Promise<void>; onClose: () => void }) {
  const [spec, setSpec] = useState<LogoSpec>({ ...DEFAULT_LOGO, text: title });
  const [backdrop, setBackdrop] = useState<"light" | "dark">("light");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const set = (patch: Partial<LogoSpec>) => setSpec((s) => ({ ...s, ...patch }));

  useEffect(() => {
    const draw = () => canvas.current && drawLogo(canvas.current, spec);
    draw();
    // Fonts may still be arriving the first time.
    void document.fonts?.ready.then(draw);
  }, [spec]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !working && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, working]);

  async function save() {
    if (!canvas.current) return;
    setWorking(true);
    setError("");
    try {
      const url = await uploadSitePhoto(await logoFile(canvas.current));
      await onSave(url);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The logo could not be saved.");
      setWorking(false);
    }
  }

  const label = "text-[13px] font-semibold";
  const chip = (on: boolean) => cn("rounded-[10px] border px-3 py-2 text-[13px] font-semibold", on ? "border-brand-500 bg-brand-50 text-brand-500" : "border-line-strong hover:border-ink/40");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Make your logo">
      <div className="flex max-h-dvh w-full max-w-4xl flex-col overflow-hidden rounded-t-[22px] bg-card text-ink shadow-lift sm:max-h-[90dvh] sm:rounded-[22px]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="m-0 text-[17px] font-extrabold">Make your logo</h2>
          <button type="button" onClick={onClose} disabled={working} aria-label="Close" className="flex size-9 items-center justify-center rounded-[10px] border border-line-strong hover:bg-sand">×</button>
        </div>

        <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:overflow-hidden">
          {/* Preview */}
          <div className="flex flex-col gap-3 border-b border-line bg-sand p-5 md:border-b-0 md:border-r">
            <div className={cn("flex min-h-48 flex-1 items-center justify-center rounded-[16px] border border-line p-6", backdrop === "dark" ? "bg-[#0f1311]" : "bg-white")}>
              <canvas ref={canvas} className="h-auto max-h-44 w-auto max-w-full" aria-label="Your logo" />
            </div>
            <div className="flex items-center justify-between gap-2 text-[13px] text-muted">
              <span>See it on</span>
              <span className="inline-flex rounded-[10px] bg-card p-0.5">
                {(["light", "dark"] as const).map((b) => (
                  <button key={b} type="button" aria-pressed={backdrop === b} onClick={() => setBackdrop(b)} className={cn("h-8 rounded-[8px] px-3 text-[13px] font-semibold capitalize", backdrop === b ? "bg-ink text-white" : "text-muted hover:text-ink")}>{b}</button>
                ))}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-5 p-5 md:overflow-y-auto">
            <div>
              <p className={cn(label, "m-0")}>Layout</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {LAYOUTS.map((l) => (
                  <button key={l.key} type="button" aria-pressed={spec.layout === l.key} onClick={() => set({ layout: l.key })} className={chip(spec.layout === l.key)}>{l.label}</button>
                ))}
              </div>
            </div>

            {spec.layout !== "icon" && (
              <label className="block">
                <span className={label}>Name on the logo</span>
                <input className={cn(fieldClass, "mt-1")} value={spec.text} maxLength={30} onChange={(e) => set({ text: e.target.value })} />
              </label>
            )}

            <div>
              <p className={cn(label, "m-0")}>Icon</p>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5 sm:grid-cols-7">
                {LOGO_ICONS.map((i) => (
                  <button key={i.key} type="button" title={i.label} aria-label={i.label} aria-pressed={spec.icon === i.key} onClick={() => set({ icon: i.key })} className={cn("flex h-11 items-center justify-center rounded-[10px] border", spec.icon === i.key ? "border-brand-500 bg-brand-50 text-brand-500" : "border-line-strong text-ink hover:border-ink/40")}>
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {i.paths.map((d) => <path key={d} d={d} />)}
                    </svg>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className={cn(label, "m-0")}>Shape</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {LOGO_SHAPES.map((s) => (
                  <button key={s.key} type="button" aria-pressed={spec.shape === s.key} onClick={() => set({ shape: s.key })} className={chip(spec.shape === s.key)}>{s.label}</button>
                ))}
              </div>
            </div>

            <div>
              <p className={cn(label, "m-0")}>Colours</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {LOGO_PALETTES.map((p) => (
                  <button key={p.label} type="button" title={p.label} aria-label={`${p.label} colours`} onClick={() => set({ shapeColor: p.shape, iconColor: p.icon, textColor: p.text })} className="flex size-9 items-center justify-center rounded-full border border-line-strong" style={{ background: p.shape }}>
                    <span className="size-3.5 rounded-full" style={{ background: p.icon }} />
                  </button>
                ))}
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-[12px] text-muted">
                {([["shapeColor", "Shape"], ["iconColor", "Icon"], ["textColor", "Name"]] as const).map(([key, name]) => (
                  <label key={key} className="flex items-center gap-2">
                    <input type="color" aria-label={`${name} colour`} value={spec[key]} onChange={(e) => set({ [key]: e.target.value.toUpperCase() })} className="size-8 cursor-pointer rounded-[8px] border border-line-strong bg-card p-0.5" />
                    {name}
                  </label>
                ))}
              </div>
            </div>

            {spec.layout !== "icon" && (
              <div>
                <p className={cn(label, "m-0")}>Letters</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {LOGO_FONTS.map((f) => (
                    <button key={f.key} type="button" aria-pressed={spec.font === f.key} onClick={() => set({ font: f.key })} className={chip(spec.font === f.key)}>{f.label}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
          <div className="min-w-0 text-[13px]">
            {error ? <p role="alert" className="m-0 text-red-600">{error}</p> : hasLogo ? (
              <button type="button" disabled={working} onClick={() => void onRemove().then(onClose)} className="font-semibold text-red-600 hover:underline">Remove my logo</button>
            ) : <span className="text-muted">It shows at the top of every page.</span>}
          </div>
          <button type="button" disabled={working} onClick={() => void save()} className="inline-flex h-11 items-center gap-2 rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-6 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
            <Ico name="sparkle" className="size-4" />
            {working ? "Saving…" : "Use this logo"}
          </button>
        </div>
      </div>
    </div>
  );
}
