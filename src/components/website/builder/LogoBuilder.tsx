"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  dominantColour, downloadCanvas, drawLogo, logoOnColour, drawMarkSquare, hasMark, loadLogoFonts, LOGO_FONTS, LOGO_ICON_GROUPS, LOGO_ICONS, LOGO_PALETTES, LOGO_SHAPES, LOGO_STYLES, logoFile, normalizeSpec, pictureFromUrl, prepPicture, readPicture,
  type LogoLayout, type LogoSpec,
} from "@/lib/logo";
import { uploadSitePhoto } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { fieldClass } from "./Group";
import { Ico } from "./icons";

const LAYOUTS: { key: LogoLayout; label: string; hint: string }[] = [
  { key: "side", label: "Mark and name", hint: "Name beside the mark" },
  { key: "right", label: "Mark on the right", hint: "Name first, mark after" },
  { key: "stacked", label: "Stacked", hint: "Name under the mark" },
  { key: "icon", label: "Mark only", hint: "No name" },
  { key: "text", label: "Name only", hint: "No mark" },
];

const TABS = [
  { key: "styles", label: "Styles" },
  { key: "mark", label: "Mark" },
  { key: "shape", label: "Shape" },
  { key: "name", label: "Name" },
  { key: "layout", label: "Layout" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const ANGLES = [
  { v: 135, label: "Diagonal" },
  { v: 90, label: "Down" },
  { v: 0, label: "Across" },
];

const label = "text-[13px] font-semibold";
const chip = (on: boolean) => cn("rounded-[10px] border px-3 py-2 text-[13px] font-semibold", on ? "border-brand-500 bg-brand-500/10 text-brand-500" : "border-line-strong hover:border-ink/40");

function Slider({ name, value, min, max, step = 1, onChange, shown }: { name: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; shown?: string }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-[13px]"><span className="font-semibold">{name}</span><span className="text-muted">{shown ?? value}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-brand-500" />
    </label>
  );
}

function ColourInput({ name, value, onChange }: { name: string; value: string; onChange: (hex: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-[12px] text-muted">
      <input type="color" aria-label={`${name} colour`} value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="size-8 cursor-pointer rounded-[8px] border border-line-strong bg-card p-0.5" />
      {name}
    </label>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-brand-500" />
      {children}
    </label>
  );
}

/** A small drawing of a style, with the owner's own letter or icon. */
function Thumb({ spec, art, active, onPick, name }: { spec: LogoSpec; art: HTMLCanvasElement | null; active: boolean; onPick: () => void; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => ref.current && drawMarkSquare(ref.current, spec, 96, art);
    draw();
    void document.fonts?.ready.then(draw);
  }, [spec, art]);
  return (
    <button type="button" onClick={onPick} aria-pressed={active} className={cn("flex flex-col items-center gap-1.5 rounded-[12px] border p-2.5", active ? "border-brand-500 bg-brand-500/10" : "border-line-strong hover:border-ink/40")}>
      <span className="flex size-14 items-center justify-center rounded-[10px] bg-white"><canvas ref={ref} className="size-12" aria-hidden="true" /></span>
      <span className="text-[12px] font-semibold">{name}</span>
    </button>
  );
}

/**
 * A window to make a logo: pick a mark (an icon or a letter), a shape, colours and a name, or upload your own.
 * Saves as a picture; the recipe is kept too, so Edit opens the same logo again.
 */
export function LogoBuilder({ title, logoUrl, savedSpec, faviconSet, start = "make", onSave, onRemove, onClose }: {
  title: string;
  logoUrl: string | null;
  savedSpec: unknown;
  faviconSet: boolean;
  start?: "make" | "upload";
  onSave: (url: string, spec: LogoSpec | null, favicon?: string) => Promise<void>;
  onRemove: () => Promise<void>;
  onClose: () => void;
}) {
  const [spec, setSpec] = useState<LogoSpec>(() => {
    const s = normalizeSpec(savedSpec, title);
    return savedSpec && typeof savedSpec === "object" ? s : { ...s, fav: !faviconSet };
  });
  const [backdrop, setBackdrop] = useState<"light" | "dark" | "check">("light");
  const [tab, setTab] = useState<Tab>("styles");
  const [mode, setMode] = useState<"make" | "upload">(start);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string>("All");
  const [file, setFile] = useState<File | null>(null);
  // The owner's own picture for the mark, as they gave it (the tidying is done on a copy), and a word when it cannot be opened.
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [pictureNote, setPictureNote] = useState("");
  const [newPicture, setNewPicture] = useState(false);
  const [fileUrl, setFileUrl] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const big = useRef<HTMLCanvasElement>(null);
  const tabIcon = useRef<HTMLCanvasElement>(null);
  const phone = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLCanvasElement>(null);
  // Undo and redo. A slider being dragged counts as one change.
  const past = useRef<LogoSpec[]>([]);
  const future = useRef<LogoSpec[]>([]);
  const lastEdit = useRef({ key: "", at: 0 });
  const [, setHistoryTick] = useState(0);
  const set = (patch: Partial<LogoSpec>) => {
    const key = Object.keys(patch).join(",");
    const now = Date.now();
    if (!(key === lastEdit.current.key && now - lastEdit.current.at < 800)) {
      past.current = [...past.current.slice(-49), spec];
      future.current = [];
      setHistoryTick((n) => n + 1);
    }
    lastEdit.current = { key, at: now };
    setSpec((s) => ({ ...s, ...patch }));
  };
  const undo = () => {
    const back = past.current[past.current.length - 1];
    if (!back) return;
    past.current = past.current.slice(0, -1);
    future.current = [...future.current, spec];
    lastEdit.current = { key: "", at: 0 };
    setSpec(back);
    setHistoryTick((n) => n + 1);
  };
  const redo = () => {
    const next = future.current[future.current.length - 1];
    if (!next) return;
    future.current = future.current.slice(0, -1);
    past.current = [...past.current, spec];
    lastEdit.current = { key: "", at: 0 };
    setSpec(next);
    setHistoryTick((n) => n + 1);
  };
  const fileBase = (spec.text.trim() || "logo").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "logo";
  async function download(kind: "clear" | "light" | "dark" | "mark") {
    await loadLogoFonts();
    if (kind === "mark") {
      const square = document.createElement("canvas");
      drawMarkSquare(square, eff, 512, art);
      return downloadCanvas(square, `${fileBase}-icon.png`);
    }
    const c = document.createElement("canvas");
    drawLogo(c, eff, art);
    if (kind === "clear") return downloadCanvas(c, `${fileBase}-logo.png`);
    return downloadCanvas(logoOnColour(c, kind === "light" ? "#FFFFFF" : "#111827"), `${fileBase}-logo-on-${kind === "light" ? "white" : "dark"}.png`);
  }
  const reopened = !!savedSpec && typeof savedSpec === "object";

  // A letter mark with no letter typed uses the first letter of the name.
  const eff = useMemo<LogoSpec>(() => ({ ...spec, letter: spec.letter.trim() || spec.text.trim().charAt(0) }), [spec]);
  const art = useMemo(() => (source && spec.mark === "picture" ? prepPicture(source, spec) : null), [source, spec.mark, spec.picClean, spec.picTol, spec.picMono, spec.picMono ? spec.iconColor : ""]); // eslint-disable-line react-hooks/exhaustive-deps
  const marked = hasMark(eff, art);
  // Web fonts arrive a moment after opening: draw again when they do.
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => { void loadLogoFonts().then(() => setFontTick((n) => n + 1)); }, []);

  useEffect(() => {
    const draw = () => {
      if (big.current) drawLogo(big.current, eff, art);
      if (head.current) drawLogo(head.current, eff, art);
      if (tabIcon.current) drawMarkSquare(tabIcon.current, eff, 64, art);
      if (phone.current) drawMarkSquare(phone.current, eff, 128, art);
    };
    draw();
    // Fonts may still be arriving the first time.
    void document.fonts?.ready.then(draw);
  }, [eff, mode, art, fontTick]);

  // A logo made with a picture opens with that picture again.
  useEffect(() => {
    const saved = normalizeSpec(savedSpec, title);
    if (saved.mark !== "picture" || !saved.picture) return;
    let live = true;
    void pictureFromUrl(saved.picture).then((c) => {
      if (!live) return;
      if (c) setSource(c);
      else setPictureNote("Your picture could not be opened for changes here. Choose it again to change it; the logo you have stays as it is until you press Use this logo.");
    });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !working && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, working]);

  // Let go of the chosen picture's preview when the window closes.
  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }, [fileUrl]);

  const icons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LOGO_ICONS.filter((i) => (cat === "All" || i.cat === cat) && (!q || i.label.includes(q) || i.cat.toLowerCase().includes(q)));
  }, [query, cat]);

  function choose(picked: File | undefined) {
    if (!picked) return;
    if (!/^image\/(png|jpeg|webp)$/.test(picked.type)) return setError("Use a PNG, JPG or WebP picture.");
    if (picked.size > 8 * 1024 * 1024) return setError("A logo can be up to 8 MB.");
    setError("");
    setFile(picked);
    setFileUrl(URL.createObjectURL(picked));
  }

  /** The name takes the main colour of the mark: the picture's strongest colour, or the shape's colour. */
  function matchMark() {
    const picked = spec.mark === "picture" ? dominantColour(art ?? source ?? document.createElement("canvas")) : spec.shapeColor;
    if (picked) set({ textColor: picked });
  }

  async function choosePicture(picked: File | undefined) {
    if (!picked) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(picked.type)) return setError("Use a PNG, JPG, WebP or SVG picture.");
    if (picked.size > 8 * 1024 * 1024) return setError("A picture can be up to 8 MB.");
    setError("");
    try {
      const c = await readPicture(picked);
      setSource(c);
      setNewPicture(true);
      setPictureNote("");
      set({ mark: "picture", picture: "pending" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "That picture could not be opened.");
    }
  }

  /** A ready-made look changes the colours and shape, but keeps the owner's picture if that is the mark. */
  const lookOf = (patch: Partial<LogoSpec>): Partial<LogoSpec> => {
    if (spec.mark !== "picture") return patch;
    const { mark: _m, icon: _i, letter: _l, letterFont: _lf, letterSize: _ls, iconSize: _is, iconWeight: _iw, ...rest } = patch;
    return rest;
  };

  async function save() {
    if (mode === "upload" ? !file : !big.current) return;
    setWorking(true);
    setError("");
    try {
      if (mode === "make" && big.current) { await loadLogoFonts(); drawLogo(big.current, eff, art); }
      // The picture itself is kept too, so the logo can be opened again and changed.
      let picture = spec.mark === "picture" && spec.picture !== "pending" ? spec.picture : "";
      if (mode === "make" && spec.mark === "picture" && source && (newPicture || spec.picture === "pending")) picture = await uploadSitePhoto(await logoFile(source, "picture.png"));
      const url = await uploadSitePhoto(mode === "upload" ? file! : await logoFile(big.current!));
      let favicon: string | undefined;
      if (mode === "make" && marked && spec.fav) {
        const square = document.createElement("canvas");
        drawMarkSquare(square, eff, 256, art);
        favicon = await uploadSitePhoto(await logoFile(square, "icon.png"));
      }
      await onSave(url, mode === "make" ? { ...eff, picture } : null, favicon);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The logo could not be saved.");
      setWorking(false);
    }
  }

  const backdropStyle = backdrop === "dark" ? { background: "#0f1311" } : backdrop === "check" ? { backgroundColor: "#fff", backgroundImage: "conic-gradient(#e5e7eb 25%, #fff 0 50%, #e5e7eb 0 75%, #fff 0)", backgroundSize: "16px 16px" } : { background: "#fff" };
  const bare = spec.shape === "none";
  const outline = spec.fill === "outline" && !bare;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Your logo">
      <div className="flex max-h-dvh w-full max-w-5xl flex-col overflow-hidden rounded-t-[22px] bg-card text-ink shadow-lift sm:max-h-[92dvh] sm:rounded-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="m-0 text-[17px] font-extrabold">{reopened ? "Edit your logo" : "Your logo"}</h2>
          <div className="inline-flex rounded-[10px] bg-sand p-0.5" role="group" aria-label="How to add your logo">
            {([["make", "Make one"], ["upload", "Upload my own"]] as const).map(([key, name]) => (
              <button key={key} type="button" aria-pressed={mode === key} onClick={() => { setMode(key); setError(""); }} className={cn("h-8 rounded-[8px] px-3 text-[13px] font-semibold", mode === key ? "bg-ink text-white" : "text-muted hover:text-ink")}>{name}</button>
            ))}
          </div>
          <button type="button" onClick={onClose} disabled={working} aria-label="Close" className="flex size-9 items-center justify-center rounded-[10px] border border-line-strong hover:bg-sand">×</button>
        </div>

        <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:overflow-hidden">
          {/* Preview */}
          <div className="flex flex-col gap-3 border-b border-line bg-sand p-5 md:overflow-y-auto md:border-b-0 md:border-r">
            <div className="flex min-h-44 flex-1 items-center justify-center rounded-[16px] border border-line p-6" style={backdropStyle}>
              <canvas ref={big} className={cn("h-auto max-h-44 w-auto max-w-full", mode === "upload" && "hidden")} aria-label="Your logo" />
              {mode === "upload" && (fileUrl || logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl || logoUrl || ""} alt="Your logo" className="max-h-44 w-auto max-w-full" />
              ) : (
                <p className="m-0 text-center text-sm text-muted">Your picture shows here.</p>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
              <span>See it on</span>
              <span className="inline-flex rounded-[10px] bg-card p-0.5">
                {([["light", "Light"], ["dark", "Dark"], ["check", "See-through"]] as const).map(([b, name]) => (
                  <button key={b} type="button" aria-pressed={backdrop === b} onClick={() => setBackdrop(b)} className={cn("h-8 rounded-[8px] px-3 text-[13px] font-semibold", backdrop === b ? "bg-ink text-white" : "text-muted hover:text-ink")}>{name}</button>
                ))}
              </span>
            </div>
            {mode === "make" && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex gap-1.5">
                  <button type="button" onClick={undo} disabled={!past.current.length} className="h-8 rounded-[8px] border border-line-strong px-3 font-semibold hover:border-ink/40 disabled:opacity-40">Undo</button>
                  <button type="button" onClick={redo} disabled={!future.current.length} className="h-8 rounded-[8px] border border-line-strong px-3 font-semibold hover:border-ink/40 disabled:opacity-40">Redo</button>
                </span>
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-muted">Download</span>
                  <button type="button" onClick={() => void download("clear")} className="h-8 rounded-[8px] border border-line-strong px-2.5 font-semibold hover:border-ink/40">Transparent</button>
                  <button type="button" onClick={() => void download("light")} className="h-8 rounded-[8px] border border-line-strong px-2.5 font-semibold hover:border-ink/40">On white</button>
                  <button type="button" onClick={() => void download("dark")} className="h-8 rounded-[8px] border border-line-strong px-2.5 font-semibold hover:border-ink/40">On dark</button>
                  {marked && <button type="button" onClick={() => void download("mark")} className="h-8 rounded-[8px] border border-line-strong px-2.5 font-semibold hover:border-ink/40">Mark only</button>}
                </span>
              </div>
            )}
            {mode === "make" && (
              <div className="grid grid-cols-3 gap-2">
                <div className="flex h-20 flex-col items-center justify-center gap-1.5 rounded-[12px] border border-line bg-white text-[11px] text-muted">
                  <canvas ref={tabIcon} className={cn("size-5", !marked && "hidden")} aria-hidden="true" />
                  {!marked && <span className="text-[10px]">No mark</span>}
                  Browser tab
                </div>
                <div className="flex h-20 flex-col items-center justify-center gap-1.5 rounded-[12px] border border-line bg-white text-[11px] text-muted">
                  <canvas ref={phone} className={cn("size-9 rounded-[9px]", !marked && "hidden")} aria-hidden="true" />
                  {!marked && <span className="text-[10px]">No mark</span>}
                  Phone
                </div>
                <div className="flex h-20 flex-col items-center justify-center gap-1.5 rounded-[12px] border border-line bg-white text-[11px] text-muted">
                  <canvas ref={head} className="h-6 w-auto max-w-full" aria-hidden="true" />
                  Page top
                </div>
              </div>
            )}
          </div>

          {mode === "upload" && (
            <div className="space-y-4 p-5">
              <label className="relative flex cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-[16px] border-2 border-dashed border-line-strong px-4 py-10 text-center hover:border-ink/40">
                <span className="text-[15px] font-bold">{file ? "Choose a different picture" : "Choose a picture"}</span>
                <span className="text-[13px] text-muted">PNG, JPG or WebP, up to 8 MB</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <p className="m-0 text-[13px] leading-[1.5] text-muted">A PNG with a see-through background looks best on every design. A wide logo with your name in it works well at the top of the page.</p>
            </div>
          )}

          {mode === "make" && (
            <div className="flex min-h-0 flex-col md:overflow-hidden">
              {!reopened && logoUrl && (
                <p className="m-0 border-b border-line bg-sand px-5 py-2.5 text-[12px] leading-[1.45] text-muted">Your current logo was uploaded or made before logos could be edited, so this starts a new design. Your current logo stays until you press Use this logo.</p>
              )}
              <div className="flex gap-1 overflow-x-auto border-b border-line px-5 pt-3" role="tablist" aria-label="Logo settings">
                {TABS.map((t) => (
                  <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={cn("-mb-px shrink-0 rounded-t-[10px] border-b-2 px-3.5 py-2 text-[13px] font-bold", tab === t.key ? "border-brand-500 text-brand-500" : "border-transparent text-muted hover:text-ink")}>{t.label}</button>
                ))}
              </div>

              <div className="min-h-0 flex-1 space-y-5 p-5 md:overflow-y-auto">
                {tab === "styles" && (
                  <div>
                    <p className="m-0 mb-2 text-[13px] text-muted">Pick a look, then change anything you like in the other tabs.</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {LOGO_STYLES.map((s) => {
                        const look = { ...eff, ...lookOf(s.patch) };
                        return <Thumb key={s.label} name={s.label} spec={look} art={art} active={false} onPick={() => set(lookOf(s.patch))} />;
                      })}
                    </div>
                  </div>
                )}

                {tab === "mark" && (
                  <>
                    <div>
                      <p className={cn(label, "m-0")}>Use a</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button type="button" aria-pressed={spec.mark === "icon"} onClick={() => set({ mark: "icon" })} className={chip(spec.mark === "icon")}>Icon</button>
                        <button type="button" aria-pressed={spec.mark === "letter"} onClick={() => set({ mark: "letter" })} className={chip(spec.mark === "letter")}>Letter</button>
                        <button type="button" aria-pressed={spec.mark === "picture"} onClick={() => set({ mark: "picture", picture: spec.picture || (source ? "pending" : "") })} className={chip(spec.mark === "picture")}>My picture</button>
                      </div>
                    </div>

                    {spec.mark === "picture" ? (
                      <>
                        <label className="relative flex cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-[14px] border-2 border-dashed border-line-strong px-4 py-6 text-center hover:border-ink/40">
                          <span className="text-[14px] font-bold">{source ? "Choose a different picture" : "Choose your icon or picture"}</span>
                          <span className="text-[12px] text-muted">PNG, JPG, WebP or SVG, up to 8 MB. Your name goes beside it.</span>
                          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={(e) => { void choosePicture(e.target.files?.[0]); e.target.value = ""; }} />
                        </label>
                        {pictureNote && <p className="m-0 text-[12px] leading-[1.45] text-muted">{pictureNote}</p>}
                        {source && (
                          <>
                            <div>
                              <p className={cn(label, "m-0")}>Where it sits</p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                <button type="button" aria-pressed={spec.picFit === "free"} onClick={() => set({ picFit: "free" })} className={chip(spec.picFit === "free")}>As it is</button>
                                <button type="button" aria-pressed={spec.picFit === "shape"} onClick={() => set({ picFit: "shape", ...(spec.shape === "none" ? { shape: "circle" as const } : {}), picSize: Math.max(spec.picSize, 100) })} className={chip(spec.picFit === "shape")}>Inside a shape</button>
                              </div>
                              {spec.picFit === "shape" && <p className="m-0 mt-1.5 text-[12px] text-muted">Choose the shape and its colour in the Shape tab.</p>}
                            </div>
                            <Slider name="Size" value={spec.picSize} min={spec.picFit === "shape" ? 60 : 40} max={spec.picFit === "shape" ? 160 : 140} step={5} onChange={(n) => set({ picSize: n })} shown={`${spec.picSize}%`} />
                            <Toggle on={spec.picClean} onChange={(v) => set({ picClean: v })}>Take off the plain background</Toggle>
                            {spec.picClean && <Slider name="How much counts as background" value={spec.picTol} min={5} max={80} onChange={(n) => set({ picTol: n })} />}
                            <Toggle on={spec.picMono} onChange={(v) => set({ picMono: v })}>Make it one colour</Toggle>
                            {spec.picMono && (
                              <>
                                <ColourInput name="Colour of the picture" value={spec.iconColor} onChange={(c) => set({ iconColor: c })} />
                                <p className="m-0 text-[12px] text-muted">Best for a plain dark icon. A picture with a plain background becomes a mark in this colour.</p>
                              </>
                            )}
                          </>
                        )}
                      </>
                    ) : spec.mark === "icon" ? (
                      <>
                        <div>
                          <input className={fieldClass} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${LOGO_ICONS.length} icons: food, shop, heart…`} aria-label="Search icons" />
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {["All", ...LOGO_ICON_GROUPS].map((g) => (
                              <button key={g} type="button" aria-pressed={cat === g} onClick={() => setCat(g)} className={cn("rounded-full border px-2.5 py-1 text-[12px] font-semibold", cat === g ? "border-brand-500 bg-brand-500/10 text-brand-500" : "border-line-strong text-muted hover:border-ink/40")}>{g}</button>
                            ))}
                          </div>
                          <div className="mt-2.5 grid max-h-60 grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-8">
                            {icons.map((i) => (
                              <button key={i.key} type="button" title={i.label} aria-label={i.label} aria-pressed={spec.icon === i.key} onClick={() => set({ icon: i.key })} className={cn("flex h-11 items-center justify-center rounded-[10px] border", spec.icon === i.key ? "border-brand-500 bg-brand-500/10 text-brand-500" : "border-line-strong text-ink hover:border-ink/40")}>
                                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  {i.paths.map((d, n) => <path key={n} d={d} />)}
                                </svg>
                              </button>
                            ))}
                            {icons.length === 0 && <p className="col-span-full m-0 py-4 text-center text-[13px] text-muted">No icon matches. Try another word, or use a letter.</p>}
                          </div>
                        </div>
                        <Slider name="Icon size" value={spec.iconSize} min={30} max={80} onChange={(n) => set({ iconSize: n })} shown={`${spec.iconSize}%`} />
                        <Slider name="Line thickness" value={spec.iconWeight} min={10} max={30} onChange={(n) => set({ iconWeight: n })} shown={(spec.iconWeight / 10).toFixed(1)} />
                      </>
                    ) : (
                      <>
                        <label className="block">
                          <span className={label}>Letter or initials</span>
                          <input className={cn(fieldClass, "mt-1")} value={spec.letter} maxLength={3} placeholder={spec.text.trim().charAt(0) || "A"} onChange={(e) => set({ letter: e.target.value })} />
                          <span className="mt-1 block text-[12px] text-muted">Up to three. Leave it empty to use the first letter of your name.</span>
                        </label>
                        <div>
                          <p className={cn(label, "m-0")}>Lettering</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {LOGO_FONTS.map((f) => (
                              <button key={f.key} type="button" aria-pressed={spec.letterFont === f.key} onClick={() => set({ letterFont: f.key })} className={chip(spec.letterFont === f.key)}>{f.label}</button>
                            ))}
                          </div>
                        </div>
                        <Slider name="Letter size" value={spec.letterSize} min={30} max={80} onChange={(n) => set({ letterSize: n })} shown={`${spec.letterSize}%`} />
                      </>
                    )}
                    {spec.mark !== "picture" && !bare && !outline && <ColourInput name={spec.mark === "icon" ? "Icon colour" : "Letter colour"} value={spec.iconColor} onChange={(c) => set({ iconColor: c })} />}
                    {spec.mark !== "picture" && (bare || outline) && <p className="m-0 text-[12px] text-muted">{bare ? "With no shape, the mark uses the shape colour." : "With an outline, the mark uses the outline colour."} Change it in the Shape tab.</p>}
                  </>
                )}

                {tab === "shape" && (
                  <>
                    <div>
                      <p className={cn(label, "m-0")}>Shape</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {LOGO_SHAPES.map((s) => (
                          <button key={s.key} type="button" aria-pressed={spec.shape === s.key} onClick={() => set({ shape: s.key })} className={chip(spec.shape === s.key)}>{s.label}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className={cn(label, "m-0")}>Fill</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {([["solid", "Solid"], ["gradient", "Gradient"], ["outline", "Outline"]] as const).map(([k, n]) => (
                          <button key={k} type="button" aria-pressed={spec.fill === k} onClick={() => set({ fill: k })} className={chip(spec.fill === k)}>{n}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className={cn(label, "m-0")}>Colours</p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {LOGO_PALETTES.map((p) => (
                          <button key={p.label} type="button" title={p.label} aria-label={`${p.label} colours`} onClick={() => set({ shapeColor: p.shape, shapeColor2: p.shape2, iconColor: p.icon, textColor: p.text })} className="flex size-9 items-center justify-center rounded-full border border-line-strong" style={{ background: `linear-gradient(135deg, ${p.shape}, ${p.shape2})` }}>
                            <span className="size-3.5 rounded-full" style={{ background: p.icon }} />
                          </button>
                        ))}
                      </div>
                      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        <ColourInput name={bare ? "Mark colour" : outline ? "Outline colour" : "Shape colour"} value={spec.shapeColor} onChange={(c) => set({ shapeColor: c })} />
                        {spec.fill === "gradient" && <ColourInput name="Second colour" value={spec.shapeColor2} onChange={(c) => set({ shapeColor2: c })} />}
                      </div>
                    </div>
                    {spec.fill === "gradient" && (
                      <div>
                        <p className={cn(label, "m-0")}>Gradient direction</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {ANGLES.map((a) => (
                            <button key={a.v} type="button" aria-pressed={spec.angle === a.v} onClick={() => set({ angle: a.v })} className={chip(spec.angle === a.v)}>{a.label}</button>
                          ))}
                        </div>
                      </div>
                    )}
                    <Toggle on={spec.shadow} onChange={(v) => set({ shadow: v })}>Soft shadow</Toggle>
                  </>
                )}

                {tab === "name" && (
                  <>
                    <label className="block">
                      <span className={label}>Name on the logo</span>
                      <input className={cn(fieldClass, "mt-1")} value={spec.text} maxLength={30} onChange={(e) => set({ text: e.target.value })} />
                    </label>
                    {spec.layout === "icon" && <p className="m-0 text-[12px] text-muted">The layout is “Mark only”, so the name is hidden. Change it in the Layout tab.</p>}
                    <div>
                      <p className={cn(label, "m-0")}>Lettering</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {LOGO_FONTS.map((f) => (
                          <button key={f.key} type="button" aria-pressed={spec.font === f.key} onClick={() => set({ font: f.key })} className={chip(spec.font === f.key)} style={{ font: f.css(14) }}>{f.label}</button>
                        ))}
                      </div>
                    </div>
                    <Slider name="Size" value={spec.textSize} min={60} max={150} step={5} onChange={(n) => set({ textSize: n })} shown={`${spec.textSize}%`} />
                    <Slider name="Space between letters" value={spec.spacing} min={-3} max={16} onChange={(n) => set({ spacing: n })} />
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                      <ColourInput name={spec.twoTone ? "First word" : "Name colour"} value={spec.textColor} onChange={(c) => set({ textColor: c })} />
                      {spec.twoTone && <ColourInput name="The rest" value={spec.textColor2} onChange={(c) => set({ textColor2: c })} />}
                      <Toggle on={spec.caps} onChange={(v) => set({ caps: v })}>ALL CAPITALS</Toggle>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                      <Toggle on={spec.twoTone} onChange={(v) => set({ twoTone: v })}>First word in a different colour</Toggle>
                      <button type="button" onClick={matchMark} className="rounded-[10px] border border-line-strong px-3 py-1.5 text-[12px] font-semibold hover:border-ink/40">Use the colour of my mark</button>
                    </div>

                    <div className="mt-2 border-t border-line pt-4">
                      <label className="block">
                        <span className={label}>Tagline (a smaller line under the name)</span>
                        <input className={cn(fieldClass, "mt-1")} value={spec.tagline} maxLength={40} placeholder="For example: Faith. Family. Future." onChange={(e) => set({ tagline: e.target.value })} />
                      </label>
                      {spec.tagline.trim() && (
                        <div className="mt-3 space-y-3">
                          <div>
                            <p className={cn(label, "m-0")}>Tagline lettering</p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {LOGO_FONTS.map((f) => (
                                <button key={f.key} type="button" aria-pressed={spec.tagFont === f.key} onClick={() => set({ tagFont: f.key })} className={chip(spec.tagFont === f.key)} style={{ font: f.css(14) }}>{f.label}</button>
                              ))}
                            </div>
                          </div>
                          <Slider name="Tagline size" value={spec.tagSize} min={60} max={200} step={5} onChange={(n) => set({ tagSize: n })} shown={`${spec.tagSize}%`} />
                          <Slider name="Space between letters" value={spec.tagSpace} min={0} max={14} onChange={(n) => set({ tagSpace: n })} />
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                            <ColourInput name="Tagline colour" value={spec.tagColor} onChange={(c) => set({ tagColor: c })} />
                            <Toggle on={spec.tagCaps} onChange={(v) => set({ tagCaps: v })}>ALL CAPITALS</Toggle>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {tab === "layout" && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {LAYOUTS.map((l) => (
                        <button key={l.key} type="button" aria-pressed={spec.layout === l.key} onClick={() => set({ layout: l.key })} className={cn("rounded-[12px] border p-3 text-left", spec.layout === l.key ? "border-brand-500 bg-brand-500/10" : "border-line-strong hover:border-ink/40")}>
                          <span className="block text-[13px] font-bold">{l.label}</span>
                          <span className="block text-[12px] text-muted">{l.hint}</span>
                        </button>
                      ))}
                    </div>
                    {(spec.layout === "side" || spec.layout === "right" || spec.layout === "stacked") && <Slider name="Space between mark and name" value={spec.gap} min={8} max={80} onChange={(n) => set({ gap: n })} />}
                    <div className="border-t border-line pt-4">
                      <Toggle on={spec.plate} onChange={(v) => set({ plate: v })}>Put the logo on a coloured plate</Toggle>
                      {spec.plate && (
                        <div className="mt-3 space-y-3">
                          <ColourInput name="Plate colour" value={spec.plateColor} onChange={(c) => set({ plateColor: c })} />
                          <Slider name="Rounded corners" value={spec.plateRound} min={0} max={120} onChange={(n) => set({ plateRound: n })} />
                          <Slider name="Room around the logo" value={spec.platePad} min={0} max={80} onChange={(n) => set({ platePad: n })} />
                          <p className="m-0 text-[12px] text-muted">A plate keeps the logo readable on any photo or colour. Pick a colour that suits your name colour.</p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
          <div className="min-w-0 space-y-1.5 text-[13px]">
            {error ? <p role="alert" className="m-0 text-red-600">{error}</p> : (
              <>
                {mode === "make" && marked && (
                  <Toggle on={spec.fav} onChange={(v) => set({ fav: v })}>Use the mark as my browser icon too</Toggle>
                )}
                {logoUrl ? (
                  <button type="button" disabled={working} onClick={() => void onRemove().then(onClose)} className="font-semibold text-red-600 hover:underline">Remove my logo</button>
                ) : mode === "upload" || !marked ? <span className="text-muted">It shows at the top of every page.</span> : null}
              </>
            )}
          </div>
          <button type="button" disabled={working || (mode === "upload" && !file)} onClick={() => void save()} className="inline-flex h-11 items-center gap-2 rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-6 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
            <Ico name="sparkle" className="size-4" />
            {working ? "Saving…" : "Use this logo"}
          </button>
        </div>
      </div>
    </div>
  );
}
