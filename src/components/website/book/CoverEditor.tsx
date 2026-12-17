"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { COVER_EFFECTS, COVER_FONTS, COVER_LAYOUTS, COVER_PALETTES, DEFAULT_COVER, coverColours, loadCoverFonts, type CoverSpec, type EffectKey, type Placed } from "@/lib/book-cover";
import { cutOut, swapCutout, withCutout } from "@/lib/cutout";
import { BookCover } from "./BookCover";
import { CutoutEditor } from "./CutoutEditor";
import { StockPhotoPicker } from "../builder/StockPhotoPicker";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-9 items-center justify-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

/** Reads a picture, scales it down so it stays light, and answers with its size. */
export async function readCoverPicture(file: File, longest: number, focusY = 0): Promise<Placed> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a picture (JPG, PNG or WebP).");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error("That picture could not be opened."));
      i.src = url;
    });
    const scale = Math.min(1, longest / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't prepare pictures.");
    ctx.drawImage(img, 0, 0, w, h);
    return { src: canvas.toDataURL("image/jpeg", 0.88), w, h, x: 0, y: focusY, zoom: 1 };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Section({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="space-y-2.5 border-b border-line py-4 last:border-0">
      <h3 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">{title}</h3>
      {hint && <p className="m-0 text-[12px] text-muted">{hint}</p>}
      {children}
    </section>
  );
}

function Slider({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="grid grid-cols-[110px_1fr_34px] items-center gap-2 text-[13px]">
      <span className="text-muted">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} className="w-full accent-brand-500" />
      <span className="text-right tabular-nums text-muted">{Math.round(value * (step < 1 ? 10 : 1)) / (step < 1 ? 10 : 1)}</span>
    </label>
  );
}

function Text({ label, value, max, onChange }: { label: string; value: string; max: number; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-[12px] text-muted">{label}</span>
      <input className={cn(field, "mt-0.5")} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** The cover designer: the cover on the left, every choice on the right. Nothing here saves; the page that holds it does. */
export function CoverEditor({ value, onChange }: { value: CoverSpec; onChange: (next: CoverSpec) => void }) {
  const [fontsIn, setFontsIn] = useState(0);
  const [note, setNote] = useState("");
  const [cutting, setCutting] = useState(false);
  const [touching, setTouching] = useState(false);
  const [stock, setStock] = useState(false);
  const bgInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const colours = coverColours(value);
  const set = (patch: Partial<CoverSpec>) => onChange({ ...value, ...patch });

  useEffect(() => {
    let live = true;
    void loadCoverFonts().then(() => live && setFontsIn((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);

  async function pick(file: File | undefined, kind: "background" | "photo") {
    if (!file) return;
    setNote("");
    try {
      const pic = await readCoverPicture(file, kind === "background" ? 1800 : 1400, kind === "photo" ? -60 : 0);
      if (kind === "background") {
        set({ background: { ...pic, dim: 30 } });
        if (pic.w < 900 || pic.h < 1350) setNote("This picture is small for a book cover. It may look soft when printed. A tall picture, at least 900 by 1350 pixels, works best.");
      } else {
        set({ photo: pic, showPhoto: true });
      }
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That picture could not be used.");
    }
  }


  /** A free photo the person chose: fetched through Rezlify's own address so the cover can be drawn and saved with it. */
  async function fromStock(url: string) {
    setNote("");
    const res = await fetch(`/api/cover-photo?u=${encodeURIComponent(url)}`).catch(() => null);
    if (!res || !res.ok) {
      setNote("That photo could not be loaded. Try another one.");
      return;
    }
    const blob = await res.blob();
    await pick(new File([blob], "stock.jpg", { type: blob.type || "image/jpeg" }), "background");
  }

  async function removeBackground() {
    const photo = value.photo;
    if (!photo || cutting) return;
    setNote("");
    setCutting(true);
    try {
      const r = await cutOut(photo.src);
      set({ photo: withCutout(photo, r) });
    } catch (e) {
      setNote(e instanceof Error ? e.message : "The background could not be removed.");
    } finally {
      setCutting(false);
    }
  }

  const placed = (kind: "background" | "photo", patch: Partial<Placed>) => {
    const cur = value[kind];
    if (cur) set({ [kind]: { ...cur, ...patch } } as Partial<CoverSpec>);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]" data-fonts={fontsIn}>
      <div className="lg:sticky lg:top-0 lg:self-start">
        <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[4px] border border-line-strong shadow-card" data-testid="cover-preview">
          <BookCover spec={value} preview />
        </div>
        <p className="mx-auto mt-2 max-w-[340px] text-center text-[12px] text-muted">The grey figure is a stand-in. Add your photo below.</p>
      </div>

      <div className="min-w-0">
        <Section title="Layout">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Cover layout">
            {COVER_LAYOUTS.map((l) => (
              <button key={l.key} type="button" role="radio" aria-checked={value.layout === l.key} onClick={() => set({ layout: l.key })} className={cn("rounded-[8px] border p-1 text-left", value.layout === l.key ? "border-brand-500 bg-brand-500/10" : "border-line hover:border-line-strong")}>
                <BookCover spec={{ ...value, layout: l.key, background: null }} preview className="w-full rounded-[2px]" />
                <span className="mt-1 block text-[11px] leading-tight text-muted">{l.label}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Words">
          <Text label="Line above the title" value={value.kicker} max={60} onChange={(v) => set({ kicker: v })} />
          <Text label="Title" value={value.title} max={90} onChange={(v) => set({ title: v })} />
          <Text label="Subtitle" value={value.subtitle} max={240} onChange={(v) => set({ subtitle: v })} />
          <Text label="Second subtitle, right under the first" value={value.subtitle2 ?? ""} max={240} onChange={(v) => set({ subtitle2: v })} />
          {(value.subtitle2 ?? "").trim() !== "" && ["behind", "split", "fullphoto", "arch", "minimal"].includes(value.layout) && <p className="m-0 text-[12px] text-muted">This layout has little room under the title. Two subtitles fit better on the other layouts.</p>}
          <Text label="Name on the cover" value={value.author} max={60} onChange={(v) => set({ author: v })} />
          <div className="space-y-1.5">
            <Slider label="Name left and right" value={value.authorX} min={-300} max={300} onChange={(authorX) => set({ authorX })} />
            <Slider label="Name up and down" value={value.authorY} min={-420} max={420} onChange={(authorY) => set({ authorY })} />
            {(value.authorX !== 0 || value.authorY !== 0) && <button type="button" className={small} onClick={() => set({ authorX: 0, authorY: 0 })}>Put the name back</button>}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12px] text-muted">Title font</span>
              <select className={cn(field, "mt-0.5")} value={value.titleFont} onChange={(e) => set({ titleFont: e.target.value })}>
                {COVER_FONTS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-muted">Other text font</span>
              <select className={cn(field, "mt-0.5")} value={value.bodyFont} onChange={(e) => set({ bodyFont: e.target.value })}>
                {COVER_FONTS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
              </select>
            </label>
          </div>
          <div className="space-y-1.5">
            <Slider label="Title size" value={value.titleSize ?? 100} min={70} max={120} step={5} onChange={(titleSize) => set({ titleSize })} />
            <Slider label="Subtitle size" value={value.subtitleSize ?? 100} min={70} max={120} step={5} onChange={(subtitleSize) => set({ subtitleSize })} />
            {(value.subtitle2 ?? "").trim() !== "" && <Slider label="Second subtitle size" value={value.subtitle2Size ?? 100} min={70} max={120} step={5} onChange={(subtitle2Size) => set({ subtitle2Size })} />}
            {["frame", "cream", "arch", "circle"].includes(value.layout) && (
              <label className="inline-flex h-9 items-center gap-2 text-[13px]">
                <input type="checkbox" checked={value.borders !== false} onChange={(ev) => set({ borders: ev.target.checked })} /> Border lines
              </label>
            )}
            {((value.titleSize ?? 100) !== 100 || (value.subtitleSize ?? 100) !== 100 || (value.subtitle2Size ?? 100) !== 100) && <button type="button" className={small} onClick={() => set({ titleSize: 100, subtitleSize: 100, subtitle2Size: 100 })}>Put the sizes back</button>}
          </div>
        </Section>

        <Section title="Colours">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour set">
            {COVER_PALETTES.map((p) => (
              <button key={p.key} type="button" role="radio" aria-checked={value.palette === p.key} title={p.label} aria-label={p.label} onClick={() => set({ palette: p.key, colours: {} })} className={cn("flex h-10 w-14 overflow-hidden rounded-[8px] border-2", value.palette === p.key && Object.keys(value.colours).length === 0 ? "border-brand-500" : "border-line")}>
                <span className="flex-1" style={{ background: p.bg }} />
                <span className="w-4" style={{ background: p.accent }} />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([["bg", "Background"], ["ink", "Text"], ["accent", "Highlight"]] as const).map(([k, label]) => (
              <label key={k} className="block text-[12px] text-muted">
                {label}
                <input type="color" value={colours[k]} onChange={(e) => set({ colours: { ...value.colours, [k]: e.target.value } })} className="mt-0.5 block h-10 w-full cursor-pointer rounded-[10px] border border-line-strong bg-card p-1" aria-label={`${label} colour`} />
              </label>
            ))}
          </div>
        </Section>

        <Section title="Your photo" hint="Move and zoom it until it sits well in its frame.">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} onClick={() => photoInput.current?.click()}>{value.photo ? "Change photo" : "Add your photo"}</button>
            {value.photo && <button type="button" className={small} onClick={() => set({ photo: null })}>Remove</button>}
            <label className="inline-flex h-9 items-center gap-2 text-[13px]">
              <input type="checkbox" checked={value.showPhoto} onChange={(e) => set({ showPhoto: e.target.checked })} /> Show a photo on this cover
            </label>
            <input ref={photoInput} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0], "photo"); e.target.value = ""; }} />
          </div>
          {value.photo && (
            <div className="flex flex-wrap gap-2">
              {!value.photo.cut && !value.photo.alt && <button type="button" className={small} disabled={cutting} onClick={() => void removeBackground()}>{cutting ? "Removing the background…" : "Remove background"}</button>}
              {value.photo.alt && <button type="button" className={small} onClick={() => set({ photo: swapCutout(value.photo as Placed) })}>{value.photo.cut ? "Show the original background" : "Remove the background again"}</button>}
              {value.photo.cut && <button type="button" className={small} onClick={() => setTouching(true)}>Touch up</button>}
            </div>
          )}
          {value.layout === "behind" && value.photo && !value.photo.cut && <p className="m-0 text-[12px] font-semibold text-amber-700">This layout puts your name behind you, so it needs the background removed.</p>}
          {value.photo && (
            <div className="space-y-1.5">
              <Slider label="Zoom" value={value.photo.zoom} min={1} max={3} step={0.05} onChange={(zoom) => placed("photo", { zoom })} />
              <Slider label="Left and right" value={value.photo.x} min={-100} max={100} onChange={(x) => placed("photo", { x })} />
              <Slider label="Up and down" value={value.photo.y} min={-100} max={100} onChange={(y) => placed("photo", { y })} />
            </div>
          )}
        </Section>

        <Section title="Background picture" hint="Your own picture goes behind everything. The words and photo stay on top.">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} onClick={() => bgInput.current?.click()}>{value.background ? "Change picture" : "Upload a picture"}</button>
            <button type="button" className={small} onClick={() => setStock(true)}>Choose a free photo</button>
            {value.background && <button type="button" className={small} onClick={() => set({ background: null })}>Remove</button>}
            <input ref={bgInput} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0], "background"); e.target.value = ""; }} />
          </div>
          {value.background && (
            <div className="space-y-1.5">
              <Slider label="Darken or lighten" value={value.background.dim} min={-80} max={90} onChange={(dim) => placed("background", { dim } as Partial<Placed>)} />
              <Slider label="Zoom" value={value.background.zoom} min={1} max={3} step={0.05} onChange={(zoom) => placed("background", { zoom })} />
              <Slider label="Left and right" value={value.background.x} min={-100} max={100} onChange={(x) => placed("background", { x })} />
              <Slider label="Up and down" value={value.background.y} min={-100} max={100} onChange={(y) => placed("background", { y })} />
            </div>
          )}
          <p className="m-0 text-[12px] text-muted">Use only pictures you own or have the right to use.</p>
          {note && <p role="status" className="m-0 text-[12px] font-semibold text-amber-700">{note}</p>}
        </Section>

        <Section title="Effects" hint="Add one or stack a few. Slide to zero to turn one off.">
          <div className="space-y-1.5">
            {COVER_EFFECTS.map((e) => (
              <Slider key={e.key} label={e.label} value={value.effects[e.key]} min={0} max={100} onChange={(v) => set({ effects: { ...value.effects, [e.key as EffectKey]: v } })} />
            ))}
          </div>
        </Section>

        <div className="pt-3">
          <button type="button" className={small} onClick={() => onChange({ ...DEFAULT_COVER })}>Start again</button>
        </div>
      </div>
      {stock && <StockPhotoPicker onPicked={fromStock} onClose={() => setStock(false)} />}
      {touching && value.photo && <CutoutEditor photo={value.photo} onClose={() => setTouching(false)} onDone={(src) => { set({ photo: { ...(value.photo as Placed), src } }); setTouching(false); }} />}
    </div>
  );
}
